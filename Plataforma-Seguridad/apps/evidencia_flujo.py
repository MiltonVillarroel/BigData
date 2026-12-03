"""Recopila una fotografía verificable del flujo Kafka–Superset en VM1."""

import argparse
import json
import os
import subprocess
from datetime import datetime, timezone
from pathlib import Path

import boto3
import requests
import trino

ROOT = Path(__file__).resolve().parents[1]
VM1 = ROOT / "vm1"
TRINO = "10.100.0.1"
BUCKET = "seguridad"


def offsets_kafka(momento):
    salida = subprocess.check_output(
        ["sudo", "docker", "compose", "exec", "-T", "k1",
         "/opt/kafka/bin/kafka-get-offsets.sh", "--bootstrap-server", "k1:9092",
         "--topic", "seguridad.eventos", "--time", str(momento)],
        cwd=VM1, text=True,
    )
    return {p: int(n) for _, p, n in (line.split(":") for line in salida.splitlines())}


def contar_bronze():
    cliente = boto3.client(
        "s3", endpoint_url=f"http://{TRINO}:19000", aws_access_key_id="lakeadmin",
        aws_secret_access_key=os.environ["S3_SECRET"], region_name="us-east-1",
    )
    contador = 0
    for prefijo in ("bronze/eventos/", "bronze/vivo/"):
        for pagina in cliente.get_paginator("list_objects_v2").paginate(
            Bucket=BUCKET, Prefix=prefijo
        ):
            for objeto in pagina.get("Contents", []):
                if not objeto["Key"].rsplit("/", 1)[-1].startswith("part-"):
                    continue
                stream = cliente.get_object(Bucket=BUCKET, Key=objeto["Key"])["Body"]
                try:
                    contador += sum(bool(linea) for linea in stream.iter_lines())
                finally:
                    stream.close()
    return contador


def contar_trino():
    conexion = trino.dbapi.connect(
        host=TRINO, port=18080, user="revision", catalog="iceberg", schema="seguridad",
        request_timeout=30,
    )
    try:
        q = conexion.cursor()
        q.execute("SELECT (SELECT count(*) FROM silver_eventos), "
                  "(SELECT sum(total) FROM actividad_host), "
                  "(SELECT sum(total) FROM resumen_minuto)")
        return dict(zip(("silver", "gold_activos", "gold_ventanas"), q.fetchone()))
    finally:
        conexion.close()


def verificar_superset():
    url = f"http://{TRINO}:18088"
    registros = []
    with requests.Session() as sesion:
        def llamar(metodo, ruta, **datos):
            respuesta = sesion.request(metodo, url + ruta, timeout=45, **datos)
            respuesta.raise_for_status()
            return respuesta.json()

        auth = llamar("POST", "/api/v1/security/login", json={
            "username": "docente", "password": (VM1 / ".docente").read_text().strip(),
            "provider": "db", "refresh": True,
        })
        sesion.headers["Authorization"] = "Bearer " + auth["access_token"]
        csrf = llamar("GET", "/api/v1/security/csrf_token/")
        sesion.headers.update({"X-CSRFToken": csrf["result"], "Referer": url + "/"})

        for i in range(1, 5):
            slug = f"seguridad-{i}"
            tablero = llamar("GET", f"/api/v1/dashboard/{slug}")["result"]
            graficos = llamar("GET", f"/api/v1/dashboard/{tablero['id']}/charts")["result"]
            grafico = llamar("GET", f"/api/v1/chart/{graficos[0]['id']}")["result"]
            contexto = grafico["query_context"]
            consulta = json.loads(contexto) if isinstance(contexto, str) else contexto
            consulta["force"] = False
            resultado = llamar("POST", "/api/v1/chart/data", json=consulta)["result"][0]
            filas = resultado["data"]
            if resultado.get("status") != "success" or not filas:
                raise RuntimeError(f"Tablero sin datos: {slug}")
            metadata = tablero.get("json_metadata") or tablero.get("metadata") or {}
            if isinstance(metadata, str):
                metadata = json.loads(metadata)
            fila = {
                "slug": slug, "titulo": tablero["dashboard_title"], "filas": len(filas),
                "refresh_segundos": metadata.get("refresh_frequency"),
            }
            if i == 1:
                fila["total"] = sum(int(f["total"]) for f in filas)
            registros.append(fila)
    return registros


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destino", type=Path)
    args = parser.parse_args()
    antes, despues = offsets_kafka(-2), offsets_kafka(-1)
    foto = {
        "timestamp_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "kafka_offsets_iniciales": antes,
        "kafka_offsets_finales": despues,
        "kafka_eventos_disponibles": sum(despues[p] - antes[p] for p in despues),
        "bronze": contar_bronze(),
        **contar_trino(),
        "superset": verificar_superset(),
    }
    texto = json.dumps(foto, ensure_ascii=False, indent=2)
    with args.destino.open("x", encoding="utf-8") as archivo:
        archivo.write(texto + "\n")
    print(texto)


if __name__ == "__main__":
    main()
