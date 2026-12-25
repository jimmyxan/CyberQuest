#!/usr/bin/env python3
"""Server locale (CLAUDE.md §3): dalla radice `python3 serve.py`, poi http://localhost:8000/game/"""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      '.js': 'text/javascript', '.tmj': 'application/json'}

    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(Path(__file__).parent), **kw)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')   # in sviluppo si vede sempre l'ultima versione
        super().end_headers()


if __name__ == '__main__':
    print('http://localhost:8000/game/')
    ThreadingHTTPServer(('', 8000), Handler).serve_forever()
