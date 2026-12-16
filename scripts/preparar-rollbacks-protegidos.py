#!/usr/bin/env python3
"""Prepara o instala bloqueos en los scripts de rollback existentes, sin cambiar su cuerpo."""
import argparse
import difflib
import fcntl
import hashlib
import json
import os
import shutil
import stat
import subprocess
import tempfile
from pathlib import Path

ROOT = Path.home() / "adamia"
NAMES = ("rollback-dev.sh", "rollback-prod.sh")
MARKER = "# ADAMIA_SHARED_ROLLBACK_V1"
HEADER = r"""# ADAMIA_SHARED_ROLLBACK_V1
# Adquirir una sola vez, tambien en invocaciones directas.
exec 9>"$HOME/adamia/.frontend-maintenance.lock" || exit 1
flock -x 9 || exit 1

"""


def digest(data):
    return hashlib.sha256(data).hexdigest()


def read_original(name):
    path = ROOT / name
    if path.is_symlink() or not path.is_file():
        raise RuntimeError(f"{path} no es un archivo regular")
    data = path.read_bytes()
    text = data.decode("utf-8")
    env = "dev" if "-dev" in name else "prod"
    if not text.startswith("#!/bin/bash\n") or MARKER in text or "flock" in text:
        raise RuntimeError(f"{name}: formato o proteccion previa inesperados")
    for required in (f"docker compose up -d --build frontend-{env}", "nginx -t", "nginx -s reload"):
        if required not in text:
            raise RuntimeError(f"{name}: falta el contenido esperado: {required}")
    first, rest = text.split("\n", 1)
    proposed = (first + "\n" + HEADER + rest).encode("utf-8")
    return data, proposed, stat.S_IMODE(path.stat().st_mode)


def prepare():
    items = {name: read_original(name) for name in NAMES}
    dest = Path(tempfile.mkdtemp(prefix="adamia-rollbacks-propuestos-"))
    manifest = {}
    for name, (original, proposed, mode) in items.items():
        (dest / (name + ".original")).write_bytes(original)
        candidate = dest / (name + ".propuesto")
        candidate.write_bytes(proposed)
        subprocess.run(["bash", "-n", str(candidate)], check=True)
        manifest[name] = {"original": digest(original), "propuesto": digest(proposed), "mode": mode}
        diff = difflib.unified_diff(original.decode().splitlines(True), proposed.decode().splitlines(True),
                                    fromfile=name, tofile=name + ".propuesto")
        print("".join(diff), end="")
    (dest / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print("\nDirectorio de revision:", dest)
    print("Solo se escribieron propuestas en ese directorio temporal.")


def apply(dest):
    dest = Path(dest)
    if dest.is_symlink() or not dest.is_dir():
        raise RuntimeError("Directorio de revision invalido")
    manifest = json.loads((dest / "manifest.json").read_text(encoding="utf-8"))
    if set(manifest) != set(NAMES):
        raise RuntimeError("Manifest invalido")
    lock_path = ROOT / ".frontend-maintenance.lock"
    if lock_path.is_symlink():
        raise RuntimeError("El archivo de bloqueo no debe ser un enlace")
    with lock_path.open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        items = {}
        for name in NAMES:
            original, expected, mode = read_original(name)
            candidate_path = dest / (name + ".propuesto")
            if candidate_path.is_symlink() or not candidate_path.is_file():
                raise RuntimeError("Propuesta invalida")
            proposed = candidate_path.read_bytes()
            meta = manifest[name]
            if digest(original) != meta["original"] or digest(proposed) != meta["propuesto"] or proposed != expected or mode != meta["mode"]:
                raise RuntimeError(f"{name} cambio desde la revision; repetir --preparar")
            subprocess.run(["bash", "-n", str(candidate_path)], check=True)
            items[name] = (original, proposed, mode)
        backup = Path(tempfile.mkdtemp(prefix="rollback-original-", dir=ROOT))
        for name, (original, _, mode) in items.items():
            target = backup / name
            target.write_bytes(original)
            target.chmod(mode)
        for name, (_, proposed, mode) in items.items():
            fd, tmp = tempfile.mkstemp(prefix=".rollback-protegido-", dir=ROOT)
            try:
                with os.fdopen(fd, "wb") as stream:
                    stream.write(proposed)
                os.chmod(tmp, mode)
                os.replace(tmp, ROOT / name)
            finally:
                if os.path.exists(tmp):
                    os.unlink(tmp)
        print("Scripts protegidos instalados; respaldo:", backup)


def main():
    parser = argparse.ArgumentParser()
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--preparar", action="store_true")
    group.add_argument("--aplicar", metavar="DIRECTORIO")
    args = parser.parse_args()
    if args.preparar:
        prepare()
    else:
        apply(args.aplicar)


if __name__ == "__main__":
    try:
        main()
    except (OSError, UnicodeError, RuntimeError, ValueError, KeyError, subprocess.CalledProcessError) as error:
        raise SystemExit(f"No se completo la operacion: {error}")
