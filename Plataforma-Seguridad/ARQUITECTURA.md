# Arquitectura distribuida del laboratorio de seguridad

El proyecto analiza eventos sintéticos de autenticación, acceso y actividad de red. Un productor Python publica documentos JSON en Kafka. Spark conserva las observaciones originales, integra dos catálogos de referencia y materializa tablas Iceberg en MinIO. Trino consulta los resultados mediante Hive Metastore y Superset presenta los indicadores. El [alcance académico](docs/ALCANCE.md) resume los requisitos del enunciado.

## Distribución física

| Nodo | Redes de servicio | Función |
|---|---|---|
| Milton · Central US | WireGuard 10.100.0.1 | NameNode, DataNode, ResourceManager, NodeManager, Kafka 1, MinIO, PostgreSQL, Hive Metastore, Spark, coordinador Trino y Superset |
| Ronaldo · Chile Central | WireGuard 10.100.0.2 | DataNode, NodeManager, Kafka 2 y trabajador Trino |
| Alejandro · Mexico Central | WireGuard 10.100.0.3 | DataNode, NodeManager, Kafka 3 y trabajador Trino |

Cada VM ejecuta su propio proyecto Compose. La red Docker `lake-seguridad-red` conecta los contenedores de las tres instancias sobre la malla WireGuard. Docker Swarm aporta el transporte de red y el descubrimiento de nombres. Los tres archivos Compose definen los procesos, los volúmenes y los límites de memoria de las aplicaciones Java. La interfaz privada de cada nodo publica Kafka en TCP 29092. En Milton, los puertos privados 19000, 18080 y 18088 corresponden a MinIO, Trino y Superset. [Docker — Redes overlay](https://docs.docker.com/engine/network/drivers/overlay/).

La [topología física](docs/TOPOLOGIA-FISICA.md) representa las regiones, los tres enlaces WireGuard y la ubicación de cada servicio.

```mermaid
flowchart LR
    P[Productor Python] --> K[Kafka KRaft · tres nodos]
    K --> B[Bronze · JSON de eventos en MinIO]
    D[Catálogos CSV y JSON] --> B
    B --> S[Spark · validación, deduplicación y JOIN]
    S --> I[Silver · tabla Iceberg]
    S --> V[Ventanas de un minuto]
    I --> G[Gold · cinco tablas Iceberg]
    V --> G
    G --> T[Trino · coordinador y dos workers]
    H[Hive Metastore y PostgreSQL] --- T
    T --> U[Superset · cuatro tableros]
    Y[YARN · tres NodeManagers] --> A[Aplicación distribuida SparkPi]
    F[HDFS · tres DataNodes] --- A
```

## Organización del Data Lakehouse

Bronze conserva los eventos originales en `s3a://seguridad/bronze/eventos`. Cada registro contiene un UUID, una marca temporal UTC, el tipo de evento, la acción, el resultado, la severidad y los identificadores ficticios del usuario y del activo. Las IP de origen y destino pertenecen a los bloques de documentación. El archivo `activos.csv` relaciona los cinco hosts con sus áreas. El archivo `severidades.json` asigna impactos ordinales de 1, 2 y 3 a la severidad baja, media y alta.

Silver valida los campos obligatorios y convierte el tiempo del evento a timestamp. Un JOIN incorpora área e impacto. Los resultados se almacenan como Parquet con compresión Snappy bajo el catálogo Iceberg. El servicio `spark-live` consulta Kafka cada diez segundos, conserva los nuevos registros de Bronze en `s3a://seguridad/bronze/vivo` e integra los eventos válidos de Silver con un `MERGE` por UUID. Gold se actualiza con los datos de Silver y agrupa los eventos por minuto y severidad. El [diseño del flujo continuo](docs/FLUJO-TIEMPO-REAL.md) describe su recuperación y la actualización de Superset.

| Tabla Gold | Granularidad | Indicador |
|---|---|---|
| actividad_host | Activo y área | Volumen e impacto acumulado |
| alertas_tipo | Tipo de evento y severidad | Distribución de eventos |
| fallos_usuario | Usuario | Autenticaciones fallidas |
| origenes_bloqueados | IP de origen | Solicitudes bloqueadas |
| resumen_minuto | Minuto y severidad | Recuento en tiempo de evento |

HDFS y YARN proporcionan almacenamiento de bloques y ejecución distribuida para la aplicación de prueba. El trabajo Medallion utiliza Spark en Milton y conserva sus datos compartidos en MinIO. Trino dispone de dos trabajadores para ejecutar las consultas. El alcance experimental de cada componente se contrasta con las evidencias del informe.

## Persistencia

El NameNode, los DataNodes y los brokers utilizan directorios de datos exclusivos del despliegue. PostgreSQL, MinIO y Superset emplean volúmenes persistentes de Docker. La réplica de bloques de HDFS y la réplica de Kafka tienen un factor configurado de tres. MinIO usa un único volumen en Milton y PostgreSQL conserva el catálogo en ese mismo nodo. La redundancia de HDFS y Kafka cubre sus propios datos. La disponibilidad del catálogo, del servicio de objetos y de la coordinación depende de Milton.
