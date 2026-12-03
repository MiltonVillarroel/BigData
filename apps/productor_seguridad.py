"""Publica eventos sintéticos de seguridad en un tópico de Kafka."""

import argparse
import json
import os
import random
import sys
from datetime import datetime, timedelta, timezone
from uuid import uuid4


# Catálogo de simulación. Cada tipo tiene acciones, resultados y pesos propios.
PERFILES = {
    "autenticacion": (
        ("inicio_sesion", "validacion_mfa"),
        ("exitoso", "fallido"),
        (85, 15),
    ),
    "control_acceso": (
        ("lectura_recurso", "cambio_permiso"),
        ("permitido", "bloqueado"),
        (90, 10),
    ),
    "evento_red": (
        ("conexion_entrante", "conexion_saliente"),
        ("permitido", "bloqueado"),
        (90, 10),
    ),
    "alerta_seguridad": (
        ("actividad_inusual", "anomalia_autenticacion"),
        ("detectado",),
        (100,),
    ),
}
HOSTS = ("portal-01", "vpn-01", "archivos-01", "api-01", "monitor-01")
SEVERIDADES = {"fallido": "media", "bloqueado": "media", "detectado": "alta"}


def generar_evento(fecha_evento, azar):
    """Construye un registro con campos planos para su lectura posterior en Spark."""
    tipo_evento = azar.choices(tuple(PERFILES), weights=(50, 25, 20, 5), k=1)[0]
    acciones, resultados, pesos = PERFILES[tipo_evento]
    resultado = azar.choices(resultados, weights=pesos, k=1)[0]

    # Los nombres son ficticios y las IP pertenecen a bloques de documentación.
    return {
        "event_id": str(uuid4()),
        "fecha_evento": fecha_evento.isoformat(timespec="milliseconds").replace(
            "+00:00", "Z"
        ),
        "tipo_evento": tipo_evento,
        "accion": azar.choice(acciones),
        "resultado": resultado,
        "severidad": SEVERIDADES.get(resultado, "baja"),
        "usuario": f"usuario_{azar.randint(1, 200):03d}",
        "host": azar.choice(HOSTS),
        "ip_origen": f"192.0.2.{azar.randint(1, 254)}",
        "ip_destino": f"198.51.100.{azar.randint(1, 254)}",
        "sintetico": True,
    }


def main():
    # La conexión, el tópico y el volumen se ajustan desde la terminal.
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--servidores",
        default=os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:29092"),
        help="Brokers separados por comas. Valor local: localhost:29092.",
    )
    parser.add_argument("--topic", default="seguridad.eventos", help="Tópico de destino.")
    parser.add_argument(
        "--cantidad", type=int, default=100, help="Número de eventos sintéticos."
    )
    args = parser.parse_args()
    if args.cantidad < 1:
        parser.error("--cantidad debe ser mayor que cero")

    try:
        from kafka import KafkaProducer
        from kafka.errors import KafkaError
    except ImportError:
        print("Falta la dependencia kafka-python.", file=sys.stderr)
        return 1

    # El valor viaja como JSON UTF-8. El host se usa como clave de partición.
    productor = None
    confirmados = 0
    try:
        productor = KafkaProducer(
            bootstrap_servers=args.servidores,
            value_serializer=lambda evento: json.dumps(evento).encode("utf-8"),
            key_serializer=lambda host: host.encode("utf-8"),
            acks="all",
            enable_idempotence=True,
            linger_ms=10,
            request_timeout_ms=10_000,
            delivery_timeout_ms=30_000,
            max_block_ms=15_000,
        )

        # Se distribuye el tiempo de evento en diez minutos para probar ventanas.
        # Los registros se publican por lotes sin reproducir esa espera en tiempo real.
        fin = datetime.now(timezone.utc)
        ventana = timedelta(minutes=10)
        azar = random.Random()
        pendientes = []
        for indice in range(args.cantidad):
            fecha_evento = fin - ventana * (1 - (indice + 1) / args.cantidad)
            evento = generar_evento(fecha_evento, azar)
            pendientes.append(productor.send(args.topic, key=evento["host"], value=evento))

            # Cada lote se confirma antes de avanzar. Un envío solo cuenta con acuse.
            if len(pendientes) == 500 or indice + 1 == args.cantidad:
                for envio in pendientes:
                    envio.get(timeout=35)
                    confirmados += 1
                pendientes.clear()
    except KeyboardInterrupt:
        print(f"Productor detenido. Confirmados hasta la interrupción: {confirmados}.")
        return 130
    except KafkaError as error:
        print(f"Error de Kafka tras {confirmados} confirmaciones: {error}", file=sys.stderr)
        return 1
    finally:
        if productor is not None:
            productor.close(timeout=5)

    print(f"{confirmados} eventos confirmados en {args.topic}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
