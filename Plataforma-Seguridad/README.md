# Proyecto Big Data · Eventos sintéticos de ciberseguridad

El laboratorio abarca tres máquinas virtuales en Azure y un flujo analítico de eventos sintéticos. Los archivos Compose representan los servicios y configuraciones correspondientes a cada nodo.

| Nodo | Dirección WireGuard | Despliegue |
|---|---|---|
| VM1 · Milton | 10.100.0.1 | [vm1/compose.yaml](vm1/compose.yaml) |
| VM2 · Ronaldo | 10.100.0.2 | [vm2/compose.yaml](vm2/compose.yaml) |
| VM3 · Alejandro | 10.100.0.3 | [vm3/compose.yaml](vm3/compose.yaml) |

## Documentación y evidencias

- [Arquitectura, diagrama y capas Medallion](ARQUITECTURA.md)
- [Topología física y distribución por VM](docs/TOPOLOGIA-FISICA.md)
- [Alcance de la simulación](docs/SIMULACION.md)
- [Secuencia de instalación, despliegue y revisión](MANUAL.md)
- [Informe de pruebas, rendimiento y recursos](PRUEBAS.md)
- [Verificación en vivo de YARN y del flujo Kafka a Superset](docs/PRUEBA-EN-VIVO.md)
- [Servicio continuo de Kafka a Superset y prueba de actualización automática](docs/FLUJO-TIEMPO-REAL.md)
- [Consultas analíticas de Trino](sql/consultas.sql)
- [Evidencias del ensayo](evidencias/)
- [Alcance de la entrega académica](docs/ALCANCE.md)
