#!/usr/bin/env bash
set -euo pipefail
i=${1:?Se requiere el numero de VM}
case "$i" in 1|2|3) ;; *) exit 2;; esac
cd "$(dirname "$0")/../vm$i"
sudo docker compose ps -a
df -h /
free -m
sudo docker stats --no-stream --format '{{.Name}} {{.CPUPerc}} {{.MemUsage}}' $(sudo docker compose ps -q)
if [ "$i" = 1 ]; then
  sudo docker compose exec -T nn hdfs dfsadmin -report
  sudo docker compose exec -T rm yarn node -list
  sudo docker compose exec -T k1 /opt/kafka/bin/kafka-topics.sh --bootstrap-server k1:9092 --describe --topic seguridad.eventos
  sudo docker compose exec -T trino1 trino --execute "SELECT node_id,coordinator,state FROM system.runtime.nodes"
fi
