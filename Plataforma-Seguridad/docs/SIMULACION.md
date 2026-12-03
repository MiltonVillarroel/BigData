# Alcance de la simulación de ciberseguridad

El laboratorio utiliza datos sintéticos para representar actividad de ciberseguridad. El productor crea registros JSON mediante reglas de muestreo y envía esos registros al tópico `seguridad.eventos`. Los contenedores, la red, los brokers, las consultas y los tableros corresponden a una infraestructura en funcionamiento.

| Elemento simulado | Representación en el conjunto de datos |
|---|---|
| Actividad de autenticación | Inicios de sesión y validaciones MFA con resultados de éxito o fallo. |
| Control de acceso | Lecturas de recursos y cambios de permiso con resultado permitido o bloqueado. |
| Actividad de red | Registros de conexiones entrantes y salientes con resultado permitido o bloqueado. |
| Alertas | Etiquetas de actividad inusual o anomalía de autenticación con severidad alta. |
| Identidades y activos | Usuarios ficticios y cinco hosts representados en el catálogo CSV de activos. |
| Direcciones de red | IP generadas en los bloques de documentación `192.0.2.0/24` y `198.51.100.0/24`. |
| Severidad e impacto | Categorías baja, media y alta, asociadas a los valores ordinales 1, 2 y 3 mediante un catálogo JSON. |
| Tiempo de evento | Marcas UTC distribuidas en una ventana sintética de diez minutos por lote. El tiempo de publicación se mide aparte. |

Las tasas de éxito, fallo y bloqueo forman parte de la configuración del generador. Una alerta es una clasificación asignada al registro simulado. El laboratorio evalúa la ingestión, validación, deduplicación, integración, agregación y visualización de registros bajo estas condiciones. Los indicadores se interpretan como resultados del escenario sintético.

## Aplicación de control

SparkPi aproxima π por muestreo y constituye una prueba independiente del planificador YARN. El trabajo Medallion emplea Spark Structured Streaming para leer los registros de Kafka, procesar los microbatches que están disponibles y preservar el avance mediante puntos de control. Los resultados de SparkPi y los indicadores de ciberseguridad pertenecen a experimentos distintos.
