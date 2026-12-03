#!/usr/bin/env bash
# Cada nodo ejecuta este script dentro de su copia de la plataforma.
set -euo pipefail
cd "$(dirname "$0")/.."
i=${1:?Se requiere el numero de VM}
case "$i" in 1|2|3) ;; *) exit 2;; esac
ip -4 addr show wg0 | grep -F "10.100.0.$i/24"
sudo docker compose version
sudo docker network inspect lake-seguridad-red >/dev/null
sudo docker pull apache/hadoop:3.3.6
sudo install -d -o 1000 -g 100 datos/nn datos/dn
sudo install -d -o 1000 -g 1000 datos/kafka
for file in capacity-scheduler.xml log4j.properties; do
  sudo docker run --rm --entrypoint cat apache/hadoop:3.3.6 "/opt/hadoop/etc/hadoop/$file" > "hadoop/$file"
done
if [ "$i" = 1 ]; then
  bash scripts/hive-conf.sh
  mkdir -p drivers/spark drivers/ivy evidencias
  curl -fsSL --retry 2 https://repo.maven.apache.org/maven2/org/postgresql/postgresql/42.7.5/postgresql-42.7.5.jar -o drivers/postgresql.jar
  python3 -m venv .venv
  .venv/bin/pip install -r requirements.txt
fi
cd "vm$i"
test -s .env
sudo docker compose config -q
sudo docker compose up -d
