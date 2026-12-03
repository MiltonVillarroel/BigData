# Verificación en vivo de YARN y del flujo Kafka a Superset

La sesión de verificación corresponde al 3 de diciembre de 2026, entre las 01:57 y las 02:00, hora de La Paz. El ensayo comprende una ejecución nueva de SparkPi sobre YARN y la propagación de un lote de 60 eventos sintéticos desde Kafka hasta Superset.

## Ejecución distribuida de SparkPi

El controlador de Spark opera en modo cliente en VM1 y delega la asignación de un ejecutor a YARN. La aplicación divide el cálculo en seis particiones. ResourceManager identifica la corrida como `application_1796257281125_0001` y registra los estados `FINISHED` y `SUCCEEDED`.

| Indicador | Resultado |
|---|---|
| Aproximación de π | 3,1398985664976107 |
| Duración transcurrida | 118,675 s |
| Registro de ejecución | [Salida de SparkPi y estado de YARN](../evidencias/vivo-2026-12-03/sparkpi.txt) |

## Propagación del lote sintético

El control registra una fotografía del estado antes de la publicación y otra después del procesamiento. El productor confirma los 60 mensajes. Structured Streaming reutiliza los puntos de control, incorpora el lote a Bronze y Silver y actualiza los agregados Gold. La comprobación consulta las tablas con Trino y solicita datos nuevos a los cuatro tableros de Superset, con omisión de la caché de consulta.

| Punto de control | Antes | Después | Incremento |
|---|---:|---:|---:|
| Kafka, eventos disponibles según los offsets | 100.000 | 100.060 | 60 |
| Bronze, líneas JSON no vacías | 100.000 | 100.060 | 60 |
| Silver, filas de `silver_eventos` en Trino | 100.000 | 100.060 | 60 |
| Gold, suma de eventos por activo en Trino | 100.000 | 100.060 | 60 |
| Gold, suma de eventos por ventana en Trino | 100.000 | 100.060 | 60 |
| Superset, suma del tablero Actividad por activo | 100.000 | 100.060 | 60 |

Los cuatro tableros responden con datos. Actividad por activo suma los 100.060 eventos entre los cinco hosts sintéticos. Gold conserva los cinco conjuntos analíticos y `resumen_minuto` contiene 54 filas por minuto y severidad. El gráfico temporal devuelve 20 filas debido al límite de visualización.

La publicación tarda 2,161 s y la actualización Medallion tarda 62,823 s. Cada tiempo corresponde a su comando en una corrida controlada con datos previos y puntos de control existentes. El flujo utiliza el disparador `availableNow` durante la prueba. La evidencia de tableros corresponde a las respuestas de su API.

## Evidencias

- [Fotografía antes de la publicación](../evidencias/vivo-2026-12-03/flujo-antes.json)
- [Fotografía después del procesamiento](../evidencias/vivo-2026-12-03/flujo-despues.json)
- [Confirmaciones del productor y recuentos de Spark](../evidencias/vivo-2026-12-03/flujo-resumen.txt)
- [Estado de SparkPi sobre YARN](../evidencias/vivo-2026-12-03/sparkpi.txt)

El [alcance de la simulación](SIMULACION.md) distingue los registros sintéticos de los componentes de infraestructura y define qué resultados se obtienen en cada experimento.
