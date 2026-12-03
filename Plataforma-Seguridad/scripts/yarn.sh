#!/usr/bin/env bash
set -euo pipefail
cd /opt/lake-seguridad/vm1
sudo docker compose exec -T spark /opt/spark/bin/spark-submit --master yarn --deploy-mode client \
  --conf spark.driver.host=spark --conf spark.driver.bindAddress=0.0.0.0 \
  --conf spark.yarn.am.memory=512m --executor-memory 512m --num-executors 1 --executor-cores 1 \
  --class org.apache.spark.examples.SparkPi /opt/spark/examples/jars/spark-examples_2.12-3.5.3.jar 6
