#!/usr/bin/env bash
# El gestor y los trabajadores ya disponen de la interfaz WireGuard del laboratorio.
set -euo pipefail
i=${1:?Numero de VM}; case "$i" in 1|2|3) ;; *) exit 2;; esac
ip="10.100.0.$i"
ip -4 addr show wg0 | grep -F "$ip/24"
sudo install -m 755 "$(dirname "$0")/proteger-malla.sh" /usr/local/sbin/proteger-malla-bigdata
sudo install -m 644 "$(dirname "$0")/lake-seguridad-red.service" /etc/systemd/system/lake-seguridad-red.service
sudo systemctl daemon-reload
sudo systemctl enable --now lake-seguridad-red.service
estado=$(sudo docker info --format '{{.Swarm.LocalNodeState}}')
if [ "$estado" = inactive ]; then
  if [ "$i" = 1 ]; then
    sudo docker swarm init --listen-addr "$ip:2377" --advertise-addr "$ip" --data-path-addr "$ip" --default-addr-pool 10.241.0.0/16 >/dev/null
  else
    read -rs -p "Token de trabajador: " token
    sudo docker swarm join --listen-addr "$ip:2377" --advertise-addr "$ip" --data-path-addr "$ip" --token "$token" 10.100.0.1:2377 >/dev/null
    unset token
  fi
fi
if [ "$i" = 1 ] && ! sudo docker network inspect lake-seguridad-red >/dev/null 2>&1; then
  sudo docker network create --attachable --driver overlay --subnet 10.240.40.0/24 --opt com.docker.network.driver.mtu=1320 lake-seguridad-red
fi
