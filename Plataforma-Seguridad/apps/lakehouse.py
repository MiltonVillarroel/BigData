"""Procesamiento de los eventos sintéticos. Cada consulta de streaming conserva su checkpoint."""
from pyspark.sql import SparkSession, functions as F
from pyspark.sql.types import BooleanType, StringType, StructField, StructType

spark = SparkSession.builder.appName("Seguridad-Medallion").getOrCreate()
spark.sparkContext.setLogLevel("WARN")
base = "s3a://seguridad"
schema = StructType([StructField(k, StringType()) for k in (
    "event_id", "fecha_evento", "tipo_evento", "accion", "resultado",
    "severidad", "usuario", "host", "ip_origen", "ip_destino"
)] + [StructField("sintetico", BooleanType())])

def materializar(frame, formato, ruta, control):
    consulta = (frame.writeStream.format(formato).outputMode("append")
                .option("path", base + ruta)
                .option("checkpointLocation", base + "/control/" + control)
                .trigger(availableNow=True).start())
    consulta.awaitTermination()

# Bronze conserva una línea JSON original por mensaje confirmado de Kafka.
raw = (spark.readStream.format("kafka")
       .option("kafka.bootstrap.servers", "k1:9092,k2:9092,k3:9092")
       .option("subscribe", "seguridad.eventos").option("startingOffsets", "earliest")
       .load().selectExpr("CAST(value AS STRING) AS value"))
materializar(raw, "text", "/bronze/eventos", "kafka")

# La validación exige datos sintéticos, identificador, campos de análisis y fecha válida.
parsed = (spark.readStream.schema(schema).json(base + "/bronze/eventos")
          .withColumn("fecha", F.to_timestamp("fecha_evento")))
valid = parsed.filter("sintetico = true AND fecha IS NOT NULL")
for field in schema.fieldNames()[:-1]:
    valid = valid.filter(F.length(F.trim(F.col(field))) > 0)
unique = valid.withWatermark("fecha", "30 minutes").dropDuplicatesWithinWatermark(["event_id"])
materializar(unique, "parquet", "/silver/flujo", "depuracion")

# Un segundo flujo calcula indicadores por ventana de un minuto en tiempo de evento.
clean = spark.read.parquet(base + "/silver/flujo")
stream = spark.readStream.schema(clean.schema).parquet(base + "/silver/flujo")
windows = (stream.groupBy(F.window("fecha", "1 minute"), "severidad").count()
           .selectExpr("window.start AS inicio", "window.end AS fin", "severidad", "count AS total"))
query = (windows.writeStream.outputMode("complete")
         .foreachBatch(lambda df, _: df.write.mode("overwrite").parquet(base + "/silver/ventanas"))
         .option("checkpointLocation", base + "/control/ventanas")
         .trigger(availableNow=True).start())
query.awaitTermination()

# La dimensión CSV clasifica los activos y la dimensión JSON aporta el nivel de impacto.
hosts = spark.read.option("header", True).csv(base + "/bronze/catalogos/activos.csv")
levels = spark.read.json(base + "/bronze/catalogos/severidades.json")
(clean.join(hosts, "host").join(levels, "severidad")
 .withColumn("impacto", F.col("impacto").cast("int")).createOrReplaceTempView("integrados"))
spark.sql("CREATE NAMESPACE IF NOT EXISTS lake.seguridad")
def tabla(nombre, seleccion):
    spark.sql(f"""CREATE OR REPLACE TABLE lake.seguridad.{nombre} USING iceberg
        TBLPROPERTIES ('write.format.default'='parquet','write.parquet.compression-codec'='snappy')
        AS {seleccion}""")

tabla("silver_eventos", "SELECT * FROM integrados")
silver = "lake.seguridad.silver_eventos"
tabla("actividad_host", f"SELECT host, area, count(*) total, sum(impacto) impacto_total FROM {silver} GROUP BY host, area")
tabla("alertas_tipo", f"SELECT tipo_evento, severidad, count(*) total FROM {silver} GROUP BY tipo_evento, severidad")
tabla("fallos_usuario", f"SELECT usuario, count(*) fallos FROM {silver} WHERE resultado='fallido' GROUP BY usuario")
tabla("origenes_bloqueados", f"SELECT ip_origen, count(*) bloqueos FROM {silver} WHERE resultado='bloqueado' GROUP BY ip_origen")
spark.read.parquet(base + "/silver/ventanas").createOrReplaceTempView("ventanas")
tabla("resumen_minuto", "SELECT inicio, fin, severidad, total FROM ventanas")
for nombre in ["silver_eventos","actividad_host","alertas_tipo","fallos_usuario","origenes_bloqueados","resumen_minuto"]:
    print("FILAS", nombre, spark.table("lake.seguridad."+nombre).count())
spark.stop()
