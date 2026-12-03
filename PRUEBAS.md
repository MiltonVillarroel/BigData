# Informe de pruebas del laboratorio

El ensayo evalúa la red, el registro de trabajadores, la integridad de los eventos y la consulta de los resultados analíticos. Las mediciones corresponden al despliegue del 2 y 3 de diciembre de 2026, en la hora local de La Paz.

## Red, HDFS y YARN

Docker informa tres instancias en estado `Ready`. El tráfico de coordinación y de la red superpuesta circula a través de las direcciones privadas de WireGuard. El tercer DataNode reconoce inicialmente el nombre del NameNode, pero su conexión RPC expira. El diagnóstico contrasta el acceso desde el contenedor afectado y desde NodeManager en la misma VM. La recreación del contenedor DataNode, con su directorio persistente, restablece su conexión. HDFS registra `dn1`, `dn2` y `dn3` y el archivo de prueba tiene tres réplicas vivas y estado `HEALTHY`.

ResourceManager reconoce tres NodeManagers. La aplicación SparkPi `application_1796254915582_0001` termina en estado `FINISHED` con resultado `SUCCEEDED` y aproxima π a 3,139705. Esta ejecución valida la asignación de recursos de YARN y la comunicación del trabajo Spark con HDFS.

## Kafka y eventos sintéticos

Kafka funciona con tres brokers en modo KRaft. El tópico `seguridad.eventos` tiene tres particiones con factor de réplica 3 y mínimo de dos réplicas sincronizadas. En la revisión del tópico, cada partición muestra tres réplicas sincronizadas y el liderazgo se reparte entre los tres brokers.

| Indicador | Resultado |
|---|---:|
| Eventos confirmados por el productor | 100.000 |
| Offset final de partición 0 | 20.047 |
| Offset final de partición 1 | 60.024 |
| Offset final de partición 2 | 19.929 |
| Eventos válidos en la muestra del consumidor Python | 30 |
| Descartes en la muestra | 0 |
| Duración de la corrida de publicación | 395,609 s |
| Tasa media de publicación confirmada | 252,8 eventos/s |

La tasa corresponde al tiempo transcurrido de una corrida, incluida la espera del productor por confirmaciones. La distribución por partición depende de la clave Kafka, que en este ensayo corresponde a cinco identificadores de host. La comparación de offsets y la muestra Python verifican aspectos distintos. Los offsets reflejan los registros publicados y la muestra permite observar la conformidad del esquema.

## Incidencia de compatibilidad

El primer trabajo de Spark materializa JSON de Bronze y archivos Parquet de Silver. El registro de las tablas Iceberg se detiene porque Hive 4.0.1 elimina el método Thrift `get_table` que utiliza el cliente de catálogo. El despliegue emplea Hive 4.0.0 y una base de datos de catálogo independiente, `metastore_lab`, para conservar la base del ensayo anterior. Los objetos y puntos de control se conservan entre intentos. [Registro técnico de Apache Iceberg](https://github.com/apache/iceberg/issues/12878).

## Capas del Data Lakehouse

El almacén de objetos registra los datos JSON de Bronze y los datos Parquet del flujo depurado. La corrida de recuperación reutiliza los puntos de control y finaliza en 66,975 s. Ese tiempo cubre la reanudación y materialización de tablas y corresponde a un conjunto de datos que ya dispone de archivos intermedios. Spark consulta el catálogo y cuenta las filas del resultado.

| Capa | Tabla | Filas |
|---|---|---:|
| Silver | silver_eventos | 100.000 |
| Gold | actividad_host | 5 |
| Gold | alertas_tipo | 7 |
| Gold | fallos_usuario | 200 |
| Gold | origenes_bloqueados | 254 |
| Gold | resumen_minuto | 33 |

Una lectura independiente cuenta 100.000 líneas de eventos en Bronze. Trino obtiene el mismo total en la tabla Silver, en la suma de Gold por activo y en la suma de Gold por ventana. Esta reconciliación confirma la conservación del volumen entre las tres capas para la corrida observada.

## Consultas y tableros

Trino reconoce un coordinador y dos trabajadores activos. Las diez consultas de `sql/consultas.sql` devuelven resultados. La consulta Q10 contrasta el volumen agregado por activo y por tipo de evento y devuelve una diferencia de cero. La API de Superset confirma la existencia de los cuatro tableros, registra el gráfico de cada uno y devuelve datos consultados a través de Trino.

| Tablero | Gráfico | Filas de la consulta |
|---|---|---:|
| Actividad por activo | Barras por host sintético | 5 |
| Evolución de eventos por minuto | Línea de tiempo | 11 |
| Autenticaciones fallidas | Barras de los usuarios con más fallos | 20 |
| Bloqueos por origen | Barras de los orígenes con más bloqueos | 20 |

Los límites de visualización corresponden a cada gráfico. La prueba valida la conexión, la configuración de los tableros y la respuesta de datos mediante la API.

## Recursos y alcance

Los archivos de evidencias registran CPU, memoria y espacio de disco en cada VM. La captura final registra aproximadamente 6,0 GiB libres en Milton y 19,9 GiB libres en cada trabajador. El muestreo de CPU y memoria corresponde a una observación puntual de los contenedores. La tasa Kafka anterior se calcula sobre una corrida completa. Las mediciones sustentan la verificación del laboratorio con el conjunto sintético suministrado.

## Trazabilidad de la entrega

La [prueba en vivo del 3 de diciembre](docs/PRUEBA-EN-VIVO.md) conserva un registro independiente de SparkPi sobre YARN y de la propagación de 60 eventos nuevos. Los recuentos anteriores corresponden a la corrida base de 100.000 eventos.

El [ensayo del servicio continuo](docs/FLUJO-TIEMPO-REAL.md) incorpora otros 30 eventos y lleva el total a 100.090. Un navegador abierto recibe el total actualizado automáticamente, con evidencia de los recuentos y de la política de reinicio.

| Requerimientos | Evidencia principal |
|---|---|
| REQ-01 a REQ-04 | Distribución en los tres Compose y diagrama de arquitectura |
| REQ-05 a REQ-07 | Trabajo Spark, directorios de objetos y tablas Iceberg |
| REQ-08 a REQ-10 | Tópico, ejecución Python, estado de YARN y resultado SparkPi |
| REQ-11 | Consultas SQL y salida de la verificación de Trino |
| REQ-12 | Registro de los tableros y ejecución de sus consultas de datos |
