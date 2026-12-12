"""Run offline and browser acceptance checks with a private, temporary static server."""

import argparse
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import subprocess
import sys
from threading import Thread
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]


@contextmanager
def static_server(base_path='/milk-tea-gallery/'):
    class Handler(SimpleHTTPRequestHandler):
        def send_head(self):
            if not urlsplit(self.path).path.startswith(base_path):
                self.send_error(404)
                return None
            self.path = '/' + self.path[len(base_path):]
            return super().send_head()

        def log_message(self, *_args):
            pass

        def copyfile(self, source, outputfile):
            try:
                super().copyfile(source, outputfile)
            except (ConnectionAbortedError, ConnectionResetError, BrokenPipeError):
                # Browsers cancel in-flight image requests when filters/pages change.
                pass

    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(ROOT / 'dist')))
    thread = Thread(target=server.serve_forever, name='tea-gallery-tests', daemon=True)
    thread.start()
    try:
        yield f'http://127.0.0.1:{server.server_port}{base_path}'
    finally:
        server.shutdown()
        server.server_close()
        thread.join()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--browser', help='Existing Chromium/Chrome executable; otherwise TEA_GALLERY_BROWSER or installed Chrome.')
    parser.add_argument('--evidence', type=Path, default=ROOT / 'evidence' / 'architecture' / 'latest')
    parser.add_argument('--base-path', default='/milk-tea-gallery/', help='Static mount path, e.g. /milk-tea-gallery/ or /.')
    args = parser.parse_args()
    if not args.base_path.startswith('/') or not args.base_path.endswith('/') or any(part in ['.', '..'] for part in args.base_path.split('/')) or any(char in args.base_path for char in ['?', '#', '\\']):
        parser.error('--base-path must be an absolute URL path ending with /, without dot segments or query strings.')

    env = {**os.environ, 'PYTHONUTF8': '1', 'PYTHONUNBUFFERED': '1', 'TEA_GALLERY_EVIDENCE': str(args.evidence.resolve())}
    if args.browser:
        env['TEA_GALLERY_BROWSER'] = str(Path(args.browser).resolve())

    def run(command):
        print('+', subprocess.list2cmdline([str(arg) for arg in command]), flush=True)
        subprocess.run(command, cwd=ROOT, env=env, check=True)

    try:
        for path in sorted([*ROOT.glob('dist/**/*.js'), *ROOT.glob('dist/**/*.mjs'), *ROOT.glob('scripts/*.mjs')]):
            if 'vendor' not in path.parts:
                run(['node', '--check', str(path)])
        run(['node', '--test', *[str(path) for path in sorted((ROOT / 'tests').glob('*.test.mjs'))]])
        run([sys.executable, '-X', 'utf8', str(ROOT / 'tests' / 'server_test.py')])
        with static_server(args.base_path) as base:
            env['TEA_GALLERY_BASE_URL'] = base
            print(f'Serving only dist at {base}', flush=True)
            for test in ['browser_test.py', 'contrast_check.py', 'image_gallery_test.py', 'resource_loading_test.py']:
                run([sys.executable, '-X', 'utf8', '-u', str(ROOT / 'tests' / test)])
        print(f'PASS all local checks; evidence: {args.evidence.resolve()}', flush=True)
        return 0
    except subprocess.CalledProcessError as error:
        print(f'FAIL command exited {error.returncode}', file=sys.stderr)
        return 1
    except OSError as error:
        print(f'FAIL unable to run checks: {error}', file=sys.stderr)
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
