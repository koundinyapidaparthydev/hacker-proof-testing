"""Serve only the bundled production app on this computer. Python 3.8+."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent / "dist"
FILES = {
    "index.html", "sw.js", "manifest.webmanifest", "icon-192.png",
    "icon-512.png", "maskable-512.png", "apple-touch-icon.png", "hackerproof.html",
}


class App(SimpleHTTPRequestHandler):
    extensions_map = {".webmanifest": "application/manifest+json", ".js": "text/javascript"}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_head(self):
        path = self.path.partition("?")[0]
        if path != "/" and path[1:] not in FILES:
            return self.send_error(404)
        return super().send_head()

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        super().end_headers()


if __name__ == "__main__":
    if not all((ROOT / name).is_file() for name in FILES):
        raise SystemExit("Missing production files. Extract the complete ZIP or run npm run build.")
    with ThreadingHTTPServer(("127.0.0.1", 4179), App) as server:
        print("Open http://localhost:4179 in your browser. Press Ctrl+C to stop.")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
