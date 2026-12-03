#!/usr/bin/env bash
set -euo pipefail
cd /opt/lake-seguridad/vm1
if sudo docker compose config --services | grep -qx spark-live; then
  printf '%s\n' 'El servicio spark-live mantiene este catálogo. Consulte docker compose logs spark-live.' >&2
  exit 1
fi
sudo docker compose exec -T spark /opt/spark/bin/spark-submit --master 'local[2]' --driver-memory 1100m \
  --packages org.apache.spark:spark-sql-kafka-0-10_2.12:3.5.3,org.apache.hadoop:hadoop-aws:3.3.4,org.apache.iceberg:iceberg-spark-runtime-3.5_2.12:1.7.2 \
  --conf spark.jars.ivy=/tmp/ivy --conf spark.jars.ivySettings=/apps/ivy.xml \
  --conf spark.sql.shuffle.partitions=4 --conf spark.sql.session.timeZone=UTC \
  --conf spark.sql.catalog.lake=org.apache.iceberg.spark.SparkCatalog \
  --conf spark.sql.catalog.lake.type=hive --conf spark.sql.catalog.lake.uri=thrift://metastore:9083 \
  --conf spark.sql.catalog.lake.warehouse=s3a://seguridad/iceberg \
  --conf spark.sql.extensions=org.apache.iceberg.spark.extensions.IcebergSparkSessionExtensions \
  /apps/lakehouse.py
