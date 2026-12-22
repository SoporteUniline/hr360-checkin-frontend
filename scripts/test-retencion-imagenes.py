import contextlib
import importlib.util
import io
import json
import sys
import tempfile
import types
import unittest
from pathlib import Path
from unittest.mock import patch

try:
    import fcntl
except ImportError:
    sys.modules['fcntl'] = types.SimpleNamespace(LOCK_SH=1, LOCK_EX=2, flock=lambda *args: None)
spec = importlib.util.spec_from_file_location('retencion', Path(__file__).with_name('retencion-imagenes-frontend.py'))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)


class Retencion(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        (self.root / 'releases').mkdir()
        (self.root / 'frontend-dev').mkdir()
        (self.root / '.frontend-maintenance.lock').touch()
        (self.root / '.frontend-image-retention-enabled').touch()
        self.images = []
        for n in range(1, 13):
            sha = format(n, '040x')
            self.images.append({'Id': 'sha256:' + sha, 'Created': '2026-01-%02dT00:00:00Z' % (13-n),
                                'RepoTags': ['adamia-frontend-dev:' + sha],
                                'Config': {'Labels': {'org.opencontainers.image.revision': sha}}})
        self.images[7]['RepoTags'].append('adamia-frontend-dev:' + format(50, '040x'))
        self.images[8]['RepoTags'].append('adamia-frontend-dev:latest')
        self.images[9]['RepoTags'].append('adamia-frontend-dev:rollback-abc')
        self.images[10]['RepoTags'].append('otro-servicio:tag')
        (self.root / 'releases' / ('frontend-dev-' + format(7, '040x'))).mkdir()
        self.calls = []

    def tearDown(self):
        self.temp.cleanup()

    def docker(self, *args):
        self.calls.append(args)
        if args[:2] == ('ps', '-aq'): return 'contenedor\n'
        if args == ('inspect', 'adamia_frontend_dev'):
            return json.dumps([{'Config': {'Labels': {'org.opencontainers.image.revision': format(1, '040x')}}}])
        if args[0] == 'inspect': return json.dumps([{'Image': self.images[11]['Id']}])
        if args[:2] == ('image', 'ls'): return '\n'.join(x['Id'] for x in self.images)
        if args[:2] == ('image', 'inspect'): return json.dumps(self.images)
        if args[:2] == ('image', 'rm'): return ''
        raise AssertionError(args)

    def run_policy(self, simulate=False):
        git = types.SimpleNamespace(stdout=format(99, '040x') + '\n')
        with patch.object(m, 'ROOT', self.root), patch.object(m, 'docker', self.docker), \
             patch.object(m.subprocess, 'run', return_value=git), \
             patch.object(sys, 'argv', ['retencion', 'dev'] + (['--simular'] if simulate else [])):
            m.main()

    def test_protecciones_y_multiples_etiquetas(self):
        self.run_policy()
        removed = [c[2] for c in self.calls if c[:2] == ('image', 'rm')]
        self.assertEqual(removed, self.images[7]['RepoTags'])

    def test_simulacion_no_elimina(self):
        self.run_policy(True)
        self.assertFalse(any(c[:2] == ('image', 'rm') for c in self.calls))

    def test_filtro_docker_parcial_no_cuenta_otro_repositorio(self):
        self.images.insert(0, {'Id': 'sha256:ajena', 'Created': '2027-01-01T00:00:00Z',
                               'RepoTags': ['adamia-frontend-dev-otro:latest'], 'Config': {}})
        # La imagen seis sigue protegida aun si Docker devuelve un repositorio parecido.
        self.run_policy()
        removed = [c[2] for c in self.calls if c[:2] == ('image', 'rm')]
        self.assertNotIn('adamia-frontend-dev:' + format(6, '040x'), removed)

    def test_interruptor_independiente_desactiva_limpieza(self):
        (self.root / '.frontend-image-retention-enabled').unlink()
        (self.root / '.frontend-retention-enabled').touch()
        self.run_policy()
        self.assertEqual(self.calls, [])

    def test_rollback_de_revision_activa_protegido(self):
        self.images[7]['RepoTags'].append('adamia-frontend-dev:rollback-' + format(1, '040x'))
        self.run_policy()
        self.assertFalse(any(c[:2] == ('image', 'rm') for c in self.calls))

    def test_commit_rollback_dev_protegido(self):
        (self.root / '.last-dev-commit').write_text(format(8, '040x'))
        self.run_policy()
        self.assertFalse(any(c[:2] == ('image', 'rm') for c in self.calls))

    def test_error_de_docker_aborta_sin_eliminar(self):
        def fail(*args):
            if args[:2] == ('image', 'inspect'): raise RuntimeError('no disponible')
            return self.docker(*args)
        with patch.object(m, 'ROOT', self.root), patch.object(m, 'docker', fail), \
             patch.object(m.subprocess, 'run', return_value=types.SimpleNamespace(stdout=format(99, '040x'))), \
             patch.object(sys, 'argv', ['retencion', 'dev']):
            with self.assertRaises(RuntimeError): m.main()
        self.assertFalse(any(c[:2] == ('image', 'rm') for c in self.calls))

    def test_error_al_identificar_contenedores_aborta(self):
        def fail(*args):
            if args == ('inspect', 'contenedor'): raise RuntimeError('no disponible')
            return self.docker(*args)
        with patch.object(m, 'ROOT', self.root), patch.object(m, 'docker', fail), \
             patch.object(m.subprocess, 'run', return_value=types.SimpleNamespace(stdout=format(99, '040x'))), \
             patch.object(sys, 'argv', ['retencion', 'dev']):
            with self.assertRaises(RuntimeError): m.main()
        self.assertFalse(any(c[:2] == ('image', 'rm') for c in self.calls))


class RetencionConReferencias(unittest.TestCase):
    def test_treinta_imagenes_por_entorno_con_rollback(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / 'releases').mkdir()
            (root / '.frontend-maintenance.lock').touch()
            (root / '.frontend-image-retention-enabled').touch()
            images = {}
            for env in ('dev', 'prod'):
                (root / ('frontend-dev' if env == 'dev' else 'frontend')).mkdir()
                (root / 'releases' / ('frontend-' + env + '-' + format(10, '040x'))).mkdir()
                for n in range(1, 31):
                    repo = 'adamia-frontend-' + env
                    ident = 'sha256:' + env + str(n)
                    tags = [repo + ':' + format(n, '040x'), repo + ':rollback-' + format(n + 1, '040x')]
                    if n == 12: tags.append(repo + ':latest')
                    if n == 13: tags.append('servicio-ajeno:' + env)
                    images[ident] = {'Id': ident, 'Created': '2026-01-%02dT00:00:00Z' % (31-n),
                                     'RepoTags': tags,
                                     'Config': {'Labels': {'org.opencontainers.image.revision': format(n, '040x')}}}
            calls = []
            def docker(*args):
                calls.append(args)
                if args[:2] == ('ps', '-aq'): return 'dev-stopped prod-stopped'
                if args[0] == 'inspect' and args[1].startswith('adamia_frontend_'):
                    return json.dumps([{'Config': {'Labels': {'org.opencontainers.image.revision': format(1, '040x')}}}])
                if args[0] == 'inspect':
                    return json.dumps([{'Image': 'sha256:dev11'}, {'Image': 'sha256:prod11'}])
                if args[:2] == ('image', 'ls'):
                    repo = args[-1] + ':'
                    return '\n'.join(i['Id'] for i in images.values() if any(t.startswith(repo) for t in i['RepoTags']))
                if args[:2] == ('image', 'inspect'):
                    return json.dumps([images[ident] for ident in args[2:]])
                if args[:2] == ('image', 'rm'):
                    tag = args[2]
                    for ident, image in list(images.items()):
                        if tag in image['RepoTags']:
                            image['RepoTags'].remove(tag)
                            if not image['RepoTags']: del images[ident]
                            return ''
                    raise AssertionError('Etiqueta no encontrada: ' + tag)
                raise AssertionError(args)
            def run(env, simulate):
                git = types.SimpleNamespace(stdout=format(2, '040x'))
                with patch.object(m, 'ROOT', root), patch.object(m, 'docker', docker), \
                     patch.object(m.subprocess, 'run', return_value=git), \
                     patch.object(sys, 'argv', ['retencion', env] + (['--simular'] if simulate else [])):
                    m.main()
            for env in ('dev', 'prod'):
                before = set(images)
                calls.clear()
                output = io.StringIO()
                with contextlib.redirect_stdout(output):
                    run(env, True)
                proposed = {line.rsplit(' (', 1)[1][:-1] for line in output.getvalue().splitlines()
                            if line.startswith('SIMULACION: eliminaria ')}
                self.assertEqual(len(proposed), 19)
                self.assertEqual(set(images), before)
                self.assertFalse(any(c[:2] == ('image', 'rm') for c in calls))
                run(env, False)
                removed = before - set(images)
                self.assertEqual(len(removed), 19, env)
                self.assertEqual(removed, proposed)
                self.assertTrue(all(i.startswith('sha256:' + env) for i in removed))
                for n in (9, 10, 11, 12, 13):
                    self.assertIn('sha256:' + env + str(n), images)
                print(env + ': 19 imagenes completas eliminadas en Docker simulado')


if __name__ == '__main__': unittest.main()
