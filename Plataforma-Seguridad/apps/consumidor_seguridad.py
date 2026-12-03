"""Lee y muestra los eventos sintéticos de seguridad publicados en Kafka."""

import argparse
import json
import os
import sys


# El contrato mínimo permite detectar JSON ajeno o incompleto en el tópico.
CAMPOS_TEXTO = (
    "event_id",
    "fecha_evento",
    "tipo_evento",
    "accion",
    "resultado",
    "severidad",
    "usuario",
    "host",
    "ip_origen",
    "ip_destino",
)


def leer_evento(valor):
    """Convierte el mensaje a un diccionario y valida sus campos básicos."""
    if valor is None:
        raise ValueError("mensaje sin contenido")
    evento = json.loads(valor.decode("utf-8"))
    if not isinstance(evento, dict):
        raise ValueError("el JSON no contiene un objeto")
    if evento.get("sintetico") is not True:
        raise ValueError("falta la marca de evento sintético")
    for campo in CAMPOS_TEXTO:
        if not isinstance(evento.get(campo), str) or not evento[campo].strip():
            raise ValueError(f"campo de texto ausente o vacío: {campo}")
    return evento


def main():
    # El grupo identifica el progreso del consumidor al volver a ejecutarlo.
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--servidores",
        default=os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:29092"),
        help="Brokers separados por comas. Valor local: localhost:29092.",
    )
    parser.add_argument("--topic", default="seguridad.eventos", help="Tópico de origen.")
    parser.add_argument("--grupo", default="revision-seguridad", help="Grupo consumidor.")
    parser.add_argument(
        "--limite", type=int, default=0, help="Mensajes por revisar. Cero escucha sin límite."
    )
    args = parser.parse_args()
    if args.limite < 0:
        parser.error("--limite no puede ser negativo")

    try:
        from kafka import KafkaConsumer
        from kafka.errors import KafkaError
    except ImportError:
        print("Falta la dependencia kafka-python.", file=sys.stderr)
        return 1

    # Un grupo nuevo comienza en el historial disponible. Un grupo existente
    # continúa desde su última posición confirmada en Kafka.
    consumidor = None
    validos = 0
    descartados = 0
    try:
        consumidor = KafkaConsumer(
            args.topic,
            bootstrap_servers=args.servidores,
            group_id=args.grupo,
            auto_offset_reset="earliest",
            enable_auto_commit=False,
        )
        print(f"Escuchando {args.topic} con el grupo {args.grupo}.", file=sys.stderr)

        # Cada consulta entrega un lote pequeño. El límite incluye descartes.
        while args.limite == 0 or validos + descartados < args.limite:
            maximo = 100
            if args.limite:
                maximo = min(maximo, args.limite - validos - descartados)
            lote = consumidor.poll(timeout_ms=1000, max_records=maximo)
            if not lote:
                continue
            for mensajes in lote.values():
                for mensaje in mensajes:
                    try:
                        evento = leer_evento(mensaje.value)
                    except ValueError as error:
                        descartados += 1
                        print(
                            f"Descartado (partición {mensaje.partition}, "
                            f"offset {mensaje.offset}): {error}",
                            file=sys.stderr,
                        )
                    else:
                        # Un evento por línea permite guardar la salida como JSONL.
                        print(json.dumps(evento, ensure_ascii=False))
                        validos += 1

            # Se confirma el lote después de mostrar los válidos y registrar los descartes.
            # Ante una interrupción antes de confirmar, el lote puede volver a leerse.
            sys.stdout.flush()
            sys.stderr.flush()
            consumidor.commit()
    except KeyboardInterrupt:
        print("Consumo detenido.", file=sys.stderr)
    except KafkaError as error:
        print(f"Error de Kafka: {error}", file=sys.stderr)
        return 1
    finally:
        if consumidor is not None:
            consumidor.close()
        print(f"Válidos: {validos}. Descartados: {descartados}.", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
