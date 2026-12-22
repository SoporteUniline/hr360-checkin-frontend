#!/usr/bin/env python3
"""Retencion conservadora de imagenes frontend. No elimina imagenes ajenas."""
import argparse
import fcntl
import json
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path.home() / 'adamia'
SHA = re.compile(r'^[0-9a-f]{40}$')


def docker(*args):
    return subprocess.run(['docker', *args], check=True, text=True, stdout=subprocess.PIPE).stdout


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('entorno', choices=['dev', 'prod'])
    parser.add_argument('--simular', action='store_true')
    args = parser.parse_args()
    repo = 'adamia-frontend-' + args.entorno
    if not args.simular and not (ROOT / '.frontend-image-retention-enabled').is_file():
        print('Retencion desactivada: se conserva todo.')
        return
    lockpath = ROOT / '.frontend-maintenance.lock'
    if args.simular and not lockpath.exists():
        raise RuntimeError('Falta el bloqueo compartido; no se puede simular con seguridad')
    with open(lockpath, 'r' if args.simular else 'a') as lock:
        fcntl.flock(lock, fcntl.LOCK_SH if args.simular else fcntl.LOCK_EX)
        releases = ROOT / 'releases'
        if releases.is_symlink() or not releases.is_dir():
            raise RuntimeError('No se pueden comprobar las releases')
        revisions = set()
        for path in releases.iterdir():
            prefix = 'frontend-' + args.entorno + '-'
            if path.name.startswith(prefix):
                revision = path.name[len(prefix):]
                if not SHA.fullmatch(revision) or path.is_symlink() or not path.is_dir():
                    raise RuntimeError('Release inesperada: ' + str(path))
                revisions.add(revision)
                if not (path / '.deploy-success').is_file():
                    print('Release sin health check conservada:', path.name, flush=True)
        checkout = ROOT / ('frontend-dev' if args.entorno == 'dev' else 'frontend')
        rev = subprocess.run(['git', '-C', str(checkout), 'rev-parse', '--verify', 'HEAD^{commit}'],
                             check=True, text=True, stdout=subprocess.PIPE).stdout.strip()
        if not SHA.fullmatch(rev):
            raise RuntimeError('Revision del checkout invalida')
        revisions.add(rev)
        rollback = ROOT / '.last-dev-commit'
        if args.entorno == 'dev' and rollback.exists():
            value = rollback.read_text().strip()
            if not re.fullmatch(r'[0-9a-f]{7,40}', value):
                raise RuntimeError('Revision de rollback invalida')
            revisions.add(value)
        active_info = json.loads(docker('inspect', 'adamia_frontend_' + args.entorno))
        active_revision = (active_info[0].get('Config', {}).get('Labels') or {}).get(
            'org.opencontainers.image.revision', '')
        if not SHA.fullmatch(active_revision):
            raise RuntimeError('Revision activa desconocida')
        revisions.add(active_revision)
        containers = docker('ps', '-aq', '--no-trunc').split()
        used = set()
        if containers:
            used = {c['Image'] for c in json.loads(docker('inspect', *containers))}
        ids = set(docker('image', 'ls', '--no-trunc', '--format', '{{.ID}}', repo).split())
        if not ids:
            print('Sin imagenes:', repo)
            return
        images = json.loads(docker('image', 'inspect', *sorted(ids)))
        # Docker filtra repositorios por coincidencia parcial; solo contar el nombre exacto.
        images = [image for image in images if any(
            tag.startswith(repo + ':') for tag in (image.get('RepoTags') or []))]
        images.sort(key=lambda image: (image['Created'], image['Id']), reverse=True)
        for index, image in enumerate(images):
            image_id = image['Id']
            tags = image.get('RepoTags') or []
            own = [tag for tag in tags if tag.startswith(repo + ':')]
            revision = (image.get('Config', {}).get('Labels') or {}).get('org.opencontainers.image.revision', '')
            own_names = [tag[len(repo)+1:] for tag in own]
            protected = (index < 6 or image_id in used or not own or
                         any(not tag.startswith(repo + ':') for tag in tags) or
                         any(name == 'latest' for name in own_names) or
                         any(not SHA.fullmatch(name) and not (name.startswith('rollback-') and
                             SHA.fullmatch(name[len('rollback-'):])) for name in own_names) or
                         any(revision.startswith(r) or any(
                             (name[len('rollback-'):] if name.startswith('rollback-') else name).startswith(r)
                             for name in own_names) for r in revisions))
            if protected:
                print('Conservar:', image_id, ' '.join(own), flush=True)
                continue
            for tag in own:
                print(('SIMULACION: eliminaria ' if args.simular else 'Eliminar ') + tag + ' (' + image_id + ')', flush=True)
                if not args.simular:
                    docker('image', 'rm', tag)


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, KeyError, subprocess.SubprocessError, RuntimeError) as exc:
        print('Retencion de imagenes abortada:', exc, file=sys.stderr)
        sys.exit(1)
