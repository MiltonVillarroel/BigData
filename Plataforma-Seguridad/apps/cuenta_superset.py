"""Prepara la cuenta admin de la defensa y verifica el acceso antes de guardar la clave."""

import getpass
import json
import os
import pathlib
import stat
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request

VM1 = pathlib.Path(__file__).resolve().parents[1] / "vm1"
ARCHIVO = VM1 / ".admin"
LOGIN = "http://10.100.0.1:18088/api/v1/security/login"


def autentica(clave):
    datos = json.dumps({
        "username": "admin", "password": clave, "provider": "db", "refresh": False,
    }).encode()
    solicitud = urllib.request.Request(LOGIN, data=datos, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(solicitud, timeout=15) as r:
            return bool(json.load(r).get("access_token"))
    except urllib.error.HTTPError as error:
        if error.code in (400, 401, 403):
            return False
        raise


def aplicar_clave(clave, permite_rotar):
    # El secreto viaja por la entrada estándar al contenedor y no forma parte del comando.
    codigo = f"clave={clave!r}\npermite_rotar={permite_rotar!r}\n" + """
from superset.app import create_app
app = create_app()
with app.app_context():
    from superset import security_manager as sm
    usuario = sm.find_user(username="admin")
    if usuario:
        if not permite_rotar:
            raise SystemExit(3)
        sm.reset_password(usuario.id, clave)
    else:
        rol = sm.find_role("Admin")
        if rol is None or not sm.add_user(
            username="admin", first_name="Admin", last_name="Big Data",
            email="admin@example.invalid", role=rol, password=clave
        ):
            raise SystemExit(4)
    print("CUENTA_APLICADA")
"""
    resultado = subprocess.run(
        ["sudo", "docker", "compose", "exec", "-T", "superset", "python", "-"],
        cwd=VM1, input=codigo, text=True, capture_output=True, timeout=90,
    )
    if resultado.returncode == 3:
        raise RuntimeError("La cuenta existente requiere su archivo privado para cambiarla.")
    if resultado.returncode or "CUENTA_APLICADA" not in resultado.stdout.splitlines():
        raise RuntimeError("Superset no confirmó la actualización de la cuenta.")


def main():
    if sys.stdin.isatty():
        nueva = getpass.getpass("Contraseña de admin: ")
        if nueva != getpass.getpass("Repite la contraseña: "):
            raise ValueError("Las contraseñas difieren.")
    else:
        nueva = sys.stdin.readline().rstrip("\r\n")
    if not nueva:
        raise ValueError("La contraseña está vacía.")

    if ARCHIVO.is_symlink() or (ARCHIVO.exists() and
        (not ARCHIVO.is_file() or stat.S_IMODE(ARCHIVO.stat().st_mode) & 0o077)):
        raise RuntimeError("El archivo de la cuenta debe ser privado y regular.")
    anterior = ARCHIVO.read_text().strip() if ARCHIVO.exists() else None
    if anterior == nueva and autentica(nueva):
        print("ADMIN_VERIFICADO")
        return
    if anterior is not None and not autentica(anterior):
        raise RuntimeError("La clave guardada no corresponde a la cuenta. Se requiere revisar el acceso.")
    with tempfile.NamedTemporaryFile(mode="w", dir=VM1, prefix=".admin.", delete=False) as archivo:
        temporal = pathlib.Path(archivo.name)
        archivo.write(nueva + "\n")
    try:
        aplicar_clave(nueva, permite_rotar=anterior is not None)
        if not autentica(nueva):
            raise RuntimeError("El inicio de sesión con la clave nueva no se verificó.")
        os.replace(temporal, ARCHIVO)
    except Exception:
        if anterior is not None and not autentica(anterior):
            aplicar_clave(anterior, permite_rotar=True)
        raise
    finally:
        temporal.unlink(missing_ok=True)
    print("ADMIN_VERIFICADO")


if __name__ == "__main__":
    try:
        main()
    except (RuntimeError, ValueError) as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
    except (OSError, subprocess.SubprocessError) as error:
        print("Error al actualizar admin: " + type(error).__name__, file=sys.stderr)
        sys.exit(1)
