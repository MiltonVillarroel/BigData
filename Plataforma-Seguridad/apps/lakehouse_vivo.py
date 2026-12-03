"""Consume Kafka de forma permanente y publica agregados Iceberg por microlote."""

import json
from datetime import datetime, timezone

from pyspark.sql import SparkSession, Window, functions as F
from pyspark.sql.types import BooleanType, StringType, StructField, StructType

BASE = "s3a://seguridad"
TOPIC = "seguridad.eventos"
CAT = "lake.seguridad"
SILVER = f"{CAT}.silver_eventos"
PROPIEDADES = "('write.format.default'='parquet','write.parquet.compression-codec'='snappy')"
CAMPOS = (
    "event_id", "fecha_evento", "tipo_evento", "accion", "resultado",
    "severidad", "usuario", "host", "ip_origen", "ip_destino",
)
SCHEMA = StructType([StructField(campo, StringType()) for campo in CAMPOS]
                    + [StructField("sintetico", BooleanType())])
AGREGADOS = {
    "actividad_host": (
        "SELECT host, area, count(*) total, sum(impacto) impacto_total "
        "FROM datos_vivos GROUP BY host, area"
    ),
    "alertas_tipo": (
        "SELECT tipo_evento, severidad, count(*) total "
        "FROM datos_vivos GROUP BY tipo_evento, severidad"
    ),
    "fallos_usuario": (
        "SELECT usuario, count(*) fallos FROM datos_vivos "
        "WHERE resultado='fallido' GROUP BY usuario"
    ),
    "origenes_bloqueados": (
        "SELECT ip_origen, count(*) bloqueos FROM datos_vivos "
        "WHERE resultado='bloqueado' GROUP BY ip_origen"
    ),
    "resumen_minuto": (
        "SELECT intervalo.start inicio, intervalo.end fin, severidad, total FROM "
        "(SELECT window(fecha, '1 minute') intervalo, severidad, count(*) total "
        "FROM datos_vivos GROUP BY window(fecha, '1 minute'), severidad)"
    ),
}


def offsets_iniciales(spark):
    """Toma el último avance *confirmado* por Bronze histórico para una migración."""
    path = spark._jvm.org.apache.hadoop.fs.Path
    conf = spark.sparkContext._jsc.hadoopConfiguration()
    hist = path(f"{BASE}/control/kafka/commits")
    fs = hist.getFileSystem(conf)
    commits = (
        [int(f.getPath().getName()) for f in fs.listStatus(hist)
         if f.getPath().getName().isdigit()]
        if fs.exists(hist) else []
    )
    if not commits:
        if fs.exists(path(f"{BASE}/bronze/eventos/_spark_metadata")):
            raise RuntimeError("Bronze histórico sin offsets confirmados, se requiere revisión")
        return "earliest"

    ruta = f"{BASE}/control/kafka/offsets/{max(commits)}"
    filas = spark.read.text(ruta).collect()
    offsets = json.loads(filas[-1].value)
    if set(offsets) != {TOPIC} or not offsets[TOPIC]:
        raise RuntimeError("El checkpoint histórico no corresponde al tópico previsto")
    return json.dumps(offsets, sort_keys=True)


def preparar_silver(spark):
    spark.sql(f"CREATE NAMESPACE IF NOT EXISTS {CAT}")
    columnas = ", ".join(f"{campo} STRING" for campo in CAMPOS)
    spark.sql(f"""CREATE TABLE IF NOT EXISTS {SILVER} (
        {columnas}, sintetico BOOLEAN, fecha TIMESTAMP, area STRING, impacto INT
    ) USING iceberg TBLPROPERTIES {PROPIEDADES}""")


def procesar_batch(batch, batch_id):
    spark = batch.sparkSession
    batch = batch.persist()
    try:
        cantidad = batch.count()
        if not cantidad:
            return

        # El identificador fijo del lote evita duplicar Bronze al reintentar.
        (batch.select(F.coalesce(F.col("payload"), F.lit("null")).alias("value"))
         .write.mode("overwrite").text(f"{BASE}/bronze/vivo/lote-{batch_id:012d}"))

        datos = (batch.select(F.from_json("payload", SCHEMA).alias("json"), "particion", "offset")
                 .select("json.*", "particion", "offset")
                 .withColumn("fecha", F.try_to_timestamp("fecha_evento"))
                 .where("sintetico = true AND fecha IS NOT NULL"))
        for campo in CAMPOS:
            datos = datos.where(F.length(F.trim(F.col(campo))) > 0)
        prioridad = Window.partitionBy("event_id").orderBy("particion", "offset")
        datos = (datos.withColumn("orden", F.row_number().over(prioridad))
                 .where("orden = 1").drop("orden", "particion", "offset"))

        hosts = spark.read.option("header", True).csv(f"{BASE}/bronze/catalogos/activos.csv")
        niveles = spark.read.json(f"{BASE}/bronze/catalogos/severidades.json")
        (datos.join(hosts, "host").join(niveles, "severidad")
         .withColumn("impacto", F.col("impacto").cast("int"))
         .createOrReplaceTempView("eventos_lote"))

        # MERGE por UUID hace idempotente Silver incluso si se repite un lote.
        columnas = (*CAMPOS, "sintetico", "fecha", "area", "impacto")
        nombres = ", ".join(columnas)
        valores = ", ".join(f"lote.{campo}" for campo in columnas)
        spark.sql(f"""MERGE INTO {SILVER} destino USING eventos_lote lote
            ON destino.event_id = lote.event_id
            WHEN NOT MATCHED THEN INSERT ({nombres}) VALUES ({valores})""")

        # Los cinco agregados usan la misma versión de Silver, incluido el
        # histórico. Cada reemplazo de Iceberg publica su propia instantánea.
        silver = spark.table(SILVER).persist()
        silver.createOrReplaceTempView("datos_vivos")
        try:
            total = silver.count()
            for tabla, seleccion in AGREGADOS.items():
                spark.sql(f"""CREATE OR REPLACE TABLE {CAT}.{tabla} USING iceberg
                    TBLPROPERTIES {PROPIEDADES} AS {seleccion}""")
        finally:
            spark.catalog.dropTempView("datos_vivos")
            silver.unpersist()
        print("LOTE_VIVO " + json.dumps({
            "lote": batch_id, "kafka": cantidad, "silver_acumulado": total,
            "utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        }), flush=True)
    finally:
        spark.catalog.dropTempView("eventos_lote")
        batch.unpersist()


def main():
    spark = SparkSession.builder.appName("Seguridad-Medallion-Vivo").getOrCreate()
    spark.sparkContext.setLogLevel("WARN")
    iniciales = offsets_iniciales(spark)
    preparar_silver(spark)
    source = (spark.readStream.format("kafka")
              .option("kafka.bootstrap.servers", "k1:9092,k2:9092,k3:9092")
              .option("subscribe", TOPIC).option("startingOffsets", iniciales)
              .option("maxOffsetsPerTrigger", 5000).load()
              .selectExpr("CAST(value AS STRING) AS payload", "partition AS particion", "offset"))
    query = (source.writeStream.queryName("seguridad-vivo").foreachBatch(procesar_batch)
             .option("checkpointLocation", f"{BASE}/control/vivo")
             .trigger(processingTime="10 seconds").start())
    print(f"FLUJO_VIVO_INICIADO {query.id} offsets_historicos={iniciales}", flush=True)
    query.awaitTermination()


if __name__ == "__main__":
    main()
