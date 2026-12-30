#!/usr/bin/env python3
"""Serves Mieke.io to this computer only. Run: python3 serve.py"""
import functools, http.server, pathlib, webbrowser

PORT = 8000

class Handler(http.server.SimpleHTTPRequestHandler):
    # Set types ourselves: some computers (often Windows) get .js/.mjs/.wasm wrong.
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm"}

    def log_message(self, *args):
        pass

root = pathlib.Path(__file__).resolve().parent
server = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), functools.partial(Handler, directory=str(root)))
url = f"http://localhost:{PORT}/"
print(f"Mieke.io is running at {url}  (Ctrl+C to stop)")
webbrowser.open(url)
try:
    server.serve_forever()
except KeyboardInterrupt:
    pass
