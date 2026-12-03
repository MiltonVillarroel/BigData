#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
base=$PWD
cd vm1
sudo docker compose exec -T k1 /opt/kafka/bin/kafka-topics.sh --bootstrap-server k1:9092 --create --if-not-exists --topic seguridad.eventos --partitions 3 --replication-factor 3
set -a; . .env; set +a
cd "$base"
.venv/bin/python apps/catalogos.py
total=$(cd vm1 && sudo docker compose exec -T k1 /opt/kafka/bin/kafka-get-offsets.sh --bootstrap-server k1:9092 --topic seguridad.eventos | awk -F: '{s+=$3} END{print s+0}')
if [ "$total" -eq 0 ]; then
  .venv/bin/python apps/productor_seguridad.py --servidores 10.100.0.1:29092,10.100.0.2:29092,10.100.0.3:29092 --cantidad 100000
else
  echo "El topico ya contiene eventos; offset final acumulado: $total."
fi
