#!/usr/bin/env python3
"""Capture the supplied inventory directly on the VPS, with terminal echo disabled."""
import argparse
import datetime
import getpass
import importlib.util
import json
import os
import shutil
import stat
import sys
import tempfile
import warnings
from pathlib import Path

from release_support import fail, load_manifest, read_names, read_public_values


def load_validator():
    spec = importlib.util.spec_from_file_location("base12_env_validator", Path(__file__).with_name("validate-env.py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def encode(value):
    return '"' + value.replace("\\", "\\\\").replace('"', '\\"') + '"'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--names-file", required=True, help="Exact JSON inventory of names supplied for this migration")
    parser.add_argument("--public-env-file", help="Optional public build values, avoiding unnecessary manual entry")
    parser.add_argument("--manifest", help="Validate all captured settings before saving")
    parser.add_argument("--output", default="/etc/base12/base12.env")
    parser.add_argument("--edit-existing", "--replace", action="store_true", help="Volver a preguntar los valores ya guardados; Enter los conserva")
    args = parser.parse_args()
    if os.geteuid() != 0:
        fail("Ejecuta esta herramienta como root en la consola del VPS.")
    warnings.simplefilter("error", getpass.GetPassWarning)
    tty_fd = os.open("/dev/tty", os.O_RDWR | getattr(os, "O_NOCTTY", 0))
    try:
        if not os.isatty(tty_fd):
            fail("Se necesita una consola interactiva que permita ocultar la entrada.")
    finally:
        os.close(tty_fd)
    output = Path(args.output).absolute()
    if output.is_symlink():
        fail("El archivo privado no puede ser un enlace simbólico.")
    names = read_names(args.names_file)
    public = read_public_values(args.public_env_file) if args.public_env_file else {}
    if set(public) - set(names):
        fail("Los nombres públicos suministrados deben estar incluidos en el inventario.")
    output.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    parent = output.parent.stat()
    if parent.st_uid != 0 or stat.S_IMODE(parent.st_mode) & 0o022:
        fail("El directorio privado debe pertenecer a root y no permitir escritura de otros usuarios.")
    validator = load_validator()
    values = validator.parse_environment_file(output) if output.exists() else {}
    print("Introduce cada valor aquí. La entrada permanece oculta y no se guarda en el historial de órdenes.")
    print("Enter deja la variable pendiente o conserva su valor anterior. Al terminar se guarda todo lo introducido.")
    print("Los valores anteriores se conservan. Esta herramienta no inicia ni habilita servicios.")
    for name in names:
        if name in public:
            values[name] = public[name]
            continue
        if values.get(name) and not args.edit_existing:
            print(name + ": ya guardada; valor oculto.")
            continue
        while True:
            value = getpass.getpass(name + " [oculto; Enter=pendiente/conservar]: ")
            if not value:
                break
            if any(ord(c) < 32 or ord(c) == 127 for c in value):
                print("Introduce una sola línea sin caracteres de control para " + name + ".")
                continue
            values[name] = value
            break
    errors = []
    if args.manifest:
        errors = validator.validate_values(values, load_manifest(args.manifest))
        if errors:
            for error in errors:
                print("PENDIENTE: " + error, file=sys.stderr)
            print("Se guardará el progreso, pero la configuración todavía no está lista para activar la web.")
    content = "# Base12: configuración privada de ejecución. Editada únicamente en este VPS.\n" + "".join(name + "=" + encode(value) + "\n" for name, value in sorted(values.items()))
    fd, temporary_name = tempfile.mkstemp(prefix=".base12-env-", dir=output.parent)
    temporary = Path(temporary_name)
    try:
        os.fchmod(fd, 0o600)
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as stream:
            stream.write(content)
            stream.flush()
            os.fsync(stream.fileno())
        if validator.parse_environment_file(temporary) != values:
            fail("Environment serialization did not round-trip. Nothing was saved.")
        if output.exists():
            backup = output.with_name(output.name + ".backup-" + datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%S%fZ"))
            if backup.exists():
                fail("A backup with this timestamp already exists.")
            backup_fd = os.open(backup, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
            with os.fdopen(backup_fd, "wb") as destination, open(output, "rb") as source:
                shutil.copyfileobj(source, destination)
                destination.flush()
                os.fsync(destination.fileno())
        os.replace(temporary, output)
        output.chmod(0o600)
        directory_fd = os.open(output.parent, os.O_RDONLY)
        try:
            os.fsync(directory_fd)
        finally:
            os.close(directory_fd)
    finally:
        if temporary.exists():
            temporary.unlink()
    pending = [name for name in names if not values.get(name)]
    print("Archivo privado guardado con permisos 0600: " + str(output))
    print("Variables guardadas: " + str(len(values)) + ". Pendientes del inventario: " + str(len(pending)) + ".")
    if pending:
        print("Pendientes: " + ", ".join(pending))
    if not args.manifest:
        print("Pendiente la comprobación frente al manifiesto de compilación. No se afirma que la configuración esté completa.")
    print("Ningún servicio ha sido iniciado o habilitado. DNS y configuración externa permanecen intactos.")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\nCaptura interrumpida. Comprueba el estado del archivo privado antes de repetir; no se han mostrado valores.", file=sys.stderr)
        sys.exit(130)
    except (ValueError, OSError, UnicodeError, getpass.GetPassWarning, json.JSONDecodeError):
        print("ERROR: No se pudo completar la captura segura. No se han mostrado valores de claves.", file=sys.stderr)
        sys.exit(1)
