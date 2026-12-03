# BigData

Este repositorio reúne la implementación y la documentación académica de una plataforma distribuida para el análisis de eventos sintéticos de ciberseguridad. El laboratorio utiliza tres máquinas virtuales de Azure interconectadas mediante WireGuard.

La [carpeta Plataforma-Seguridad](Plataforma-Seguridad/) contiene los tres archivos Docker Compose, la aplicación Spark, los clientes Kafka, las consultas SQL y la verificación de Superset.

- [Topología física de las tres máquinas](Plataforma-Seguridad/docs/TOPOLOGIA-FISICA.md)
- [Escenario y elementos simulados](Plataforma-Seguridad/docs/SIMULACION.md)
- [Manual de despliegue](Plataforma-Seguridad/MANUAL.md)
- [Informe de pruebas y evidencias](Plataforma-Seguridad/PRUEBAS.md)
- [Prueba en vivo de SparkPi y del recorrido Kafka–Superset](Plataforma-Seguridad/docs/PRUEBA-EN-VIVO.md)
- [Actualización automática de Kafka a Superset](Plataforma-Seguridad/docs/FLUJO-TIEMPO-REAL.md)
