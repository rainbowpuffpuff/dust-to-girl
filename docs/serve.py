"""Look at the page on your own computer.

    python docs/serve.py          then open http://127.0.0.1:8520

Only the standard library. Two things are special here: the two headers let the page use several cores at once
(browsers want them for shared memory), and nothing is cached, so you always see your newest version.
"""

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent


class Page(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".wasm": "application/wasm",
        ".json": "application/json",
        ".onnx": "application/octet-stream",
        ".bin": "application/octet-stream",
        ".gz": "application/octet-stream",  # the page unpacks these itself
        ".webp": "image/webp",
        ".woff2": "font/woff2",
    }

    def end_headers(self):
        self.send_header("Cross-Origin-Opener-Policy", "same-origin")
        self.send_header("Cross-Origin-Embedder-Policy", "require-corp")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_head(self):
        # never "not modified": the page is under construction
        if "If-Modified-Since" in self.headers:
            del self.headers["If-Modified-Since"]
        return super().send_head()

    def log_message(self, form, *what):
        if self.server.loud:
            super().log_message(form, *what)


def main():
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument("--port", type=int, default=8520)
    ask.add_argument("--loud", action="store_true", help="write down every request")
    o = ask.parse_args()
    server = ThreadingHTTPServer(("127.0.0.1", o.port), partial(Page, directory=str(HERE)))
    server.loud = o.loud
    print(f"http://127.0.0.1:{o.port}   (stop with Ctrl+C)", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
