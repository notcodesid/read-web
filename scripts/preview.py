"""Preview the static site with the same clean URLs and redirects as Vercel."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
import json
import sys

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / 'site'
CONFIG = json.loads((ROOT / 'vercel.json').read_text())


class PreviewHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(SITE), **kwargs)

    def send_head(self):
        url = urlsplit(self.path)
        path = unquote(url.path)
        for redirect in CONFIG.get('redirects', []):
            source = redirect['source']
            if path == source or (source.endswith('/:slug*') and path.startswith(source[:-7] + '/')):
                self.send_response(308 if redirect.get('permanent') else 307)
                self.send_header('Location', redirect['destination'])
                self.end_headers()
                return None
        if not Path(path).suffix:
            candidate = (SITE / (path.lstrip('/') + '.html')).resolve()
            if candidate.is_relative_to(SITE) and candidate.is_file():
                self.path = url.path + '.html' + ('?' + url.query if url.query else '')
        return super().send_head()


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 3001
    print(f'Bud preview: http://127.0.0.1:{port}', flush=True)
    ThreadingHTTPServer(('127.0.0.1', port), PreviewHandler).serve_forever()
