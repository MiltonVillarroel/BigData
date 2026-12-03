# Topología física del laboratorio de ciberseguridad

La infraestructura consta de tres máquinas virtuales Ubuntu en regiones distintas de Azure. WireGuard establece una malla de tres enlaces directos. La red superpuesta de Docker utiliza la malla como transporte y conecta los contenedores de los tres proyectos Compose.

```mermaid
flowchart TB
    M["VM1 · Milton<br/>Central US · zona 1<br/>WireGuard 10.100.0.1"]
    R["VM2 · Ronaldo<br/>Chile Central · zona 1<br/>WireGuard 10.100.0.2"]
    A["VM3 · Alejandro<br/>Mexico Central · zona 2<br/>WireGuard 10.100.0.3"]

    M <-->|"WireGuard"| R
    M <-->|"WireGuard"| A
    R <-->|"WireGuard"| A

    M --- M1["HDFS NameNode + DataNode 1<br/>YARN ResourceManager + NodeManager 1<br/>Kafka 1 · Trino coordinador"]
    M --- M2["MinIO · PostgreSQL · Hive Metastore<br/>Spark · Superset"]
    R --- R1["HDFS DataNode 2 · YARN NodeManager 2<br/>Kafka 2 · Trino worker 2"]
    A --- A1["HDFS DataNode 3 · YARN NodeManager 3<br/>Kafka 3 · Trino worker 3"]
```

Las flechas bidireccionales identifican los túneles entre máquinas. Las conexiones hacia las cajas inferiores indican la ubicación de los servicios. Los tres brokers Kafka y los tres DataNodes se distribuyen entre regiones. Milton concentra la coordinación y mantiene los volúmenes persistentes de MinIO, PostgreSQL y Superset.

| Capa de red | Alcance | Función |
|---|---|---|
| WireGuard | `10.100.0.0/24` | Proporciona direcciones únicas y cifrado entre las VM. |
| Docker overlay | `lake-seguridad-red`, `10.240.40.0/24` | Extiende la red de contenedores e identifica los servicios por nombre. |
| Acceso del revisor | Sesión SSH autorizada hacia VM1 | El reenvío local permite abrir Superset en el navegador del revisor. |

Los archivos [VM1](../vm1/compose.yaml), [VM2](../vm2/compose.yaml) y [VM3](../vm3/compose.yaml) definen la distribución de servicios. El [diagrama de flujo](../ARQUITECTURA.md) describe por separado la transformación de los registros.
