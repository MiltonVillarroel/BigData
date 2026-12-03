# Procesamiento continuo de Kafka a Superset

El servicio `spark-live` mantiene abierta una consulta de Spark Structured Streaming sobre `seguridad.eventos`. Docker Compose administra el proceso en VM1 con la política `unless-stopped`. El flujo se activa cada diez segundos cuando hay datos disponibles. Superset vuelve a consultar los datos de los cuatro tableros cada treinta segundos mientras están abiertos. La demora observable depende de la duración del microlote y de la siguiente consulta del tablero. [Apache Spark — Integración con Kafka](https://spark.apache.org/docs/3.5.8/structured-streaming-kafka-integration.html), [Apache Superset — Caché de gráficos](https://superset.apache.org/docs/configuration/cache/).

## Arquitectura y persistencia

```mermaid
flowchart LR
    K["Kafka: seguridad.eventos"] --> S["spark-live: disparo cada 10 s"]
    S --> B["Bronze: JSON por microlote"]
    S --> I["Silver: transacción Iceberg por UUID"]
    I --> G["Cinco tablas Gold en Iceberg"]
    G --> T["Trino"]
    T --> U["Superset: consulta cada 30 s"]
```

El primer arranque adopta el último conjunto de offsets confirmados en `control/kafka`. Las ejecuciones posteriores retoman el punto de control permanente `control/vivo`. El histórico de 100.060 eventos conserva su ubicación y el nuevo proceso escribe Bronze en un prefijo separado, `bronze/vivo`. Cada microlote tiene un directorio estable que se reutiliza si Spark debe repetirlo.

Silver valida campos obligatorios y fechas, incorpora las dimensiones de activos y severidad y realiza un `MERGE` por UUID. Ante una repetición del microlote, los UUID ya presentes se conservan. Los cinco agregados de Gold se calculan sobre una misma lectura de Silver. Iceberg publica cada tabla con su propia instantánea. Durante la actualización de los agregados, los gráficos pueden consultar instantáneas de distinto momento. El ensayo contrasta los resultados una vez concluido el microlote.

En Superset, el intervalo se guarda en los metadatos de cada tablero y la caché de datos se desactiva para los cuatro gráficos. La aplicación SparkPi conserva su función independiente de comprobación de YARN. El ensayo anterior se conserva en [Verificación en vivo](PRUEBA-EN-VIVO.md).

## Prueba del 3 de diciembre de 2026

La prueba abre **Actividad por activo** en un navegador instrumentado y espera su primera consulta. Con el tablero abierto, el productor publica un lote de 30 eventos sintéticos. El navegador registra la siguiente respuesta de datos sin recargar la página ni activar el control de actualización. Kafka confirma el lote a las 02:12:03 y el navegador observa el nuevo total a las 02:12:28,640, hora de La Paz. La diferencia observada es de aproximadamente **26 segundos**.

| Punto de observación | Antes | Después | Diferencia |
|---|---:|---:|---:|
| Kafka, según offsets disponibles | 100.060 | 100.090 | 30 |
| Bronze histórico y en vivo | 100.060 | 100.090 | 30 |
| Silver, filas de `silver_eventos` | 100.060 | 100.090 | 30 |
| Gold, agregado por activo | 100.060 | 100.090 | 30 |
| Gold, agregado por minuto y severidad | 100.060 | 100.090 | 30 |
| Superset, total consultado por el gráfico | 100.060 | 100.090 | 30 |

La medición corresponde a un solo lote en las condiciones del laboratorio. El tiempo de actualización varía según la carga y la fase del temporizador del tablero.

La comprobación de recuperación reinicia únicamente el contenedor `spark-live`. El servicio vuelve a iniciar con el mismo identificador de consulta de Spark, asociado a su punto de control, y Silver conserva 100.090 filas.

## Evidencias

- [Estado antes del lote](../evidencias/tiempo-real-2026-12-03/antes.json) y [estado después del lote](../evidencias/tiempo-real-2026-12-03/despues.json).
- [Confirmación del productor](../evidencias/tiempo-real-2026-12-03/publicacion.txt).
- [Respuestas del navegador](../evidencias/tiempo-real-2026-12-03/navegador.json) y [captura del tablero](../evidencias/tiempo-real-2026-12-03/tablero-actualizado.png).
- [Política de reinicio y estado del servicio](../evidencias/tiempo-real-2026-12-03/estado-servicio.txt).
