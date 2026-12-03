"""Registra en Bronze dos dimensiones sintéticas utilizadas por Spark."""
import os
import boto3
cliente = boto3.client("s3", endpoint_url="http://10.100.0.1:19000",
    aws_access_key_id="lakeadmin", aws_secret_access_key=os.environ["S3_SECRET"], region_name="us-east-1")
if "seguridad" not in [b["Name"] for b in cliente.list_buckets()["Buckets"]]:
    cliente.create_bucket(Bucket="seguridad")
for nombre, contenido in {
    "activos.csv": "host,area\nportal-01,web\nvpn-01,redes\narchivos-01,almacenamiento\napi-01,aplicaciones\nmonitor-01,observabilidad\n",
    "severidades.json": '{"severidad":"baja","impacto":1}\n{"severidad":"media","impacto":2}\n{"severidad":"alta","impacto":3}\n'
}.items():
    cliente.put_object(Bucket="seguridad",Key="bronze/catalogos/"+nombre,Body=contenido.encode())
print("Catálogos Bronze registrados")
