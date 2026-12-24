# -*- coding: utf-8 -*-
"""Lokalni nahled svatebni stranky.

Spusteni: dvojklik na nahled.bat, nebo v teto slozce:
    py -3 nahled.py
"""
import os
import socket
import sys
import threading
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

ROOT = os.path.dirname(os.path.abspath(__file__))
os.chdir(ROOT)


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def log_message(self, fmt, *args):
        print("[%s] %s" % (self.log_date_time_string(), fmt % args), flush=True)


def free_port(start=5500, tries=15):
    for port in range(start, start + tries):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            try:
                sock.bind(("127.0.0.1", port))
            except OSError:
                continue
            return port
    raise SystemExit("Volny port se nenasel. Zavrete starsi nahled a zkuste to znovu.")


def main():
    port = free_port()
    url = "http://127.0.0.1:%d/" % port
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print("Svatebni stranka bezi na " + url, flush=True)
    print("Upravy se projevi po obnoveni stranky. Ukonceni: Ctrl+C", flush=True)
    if os.environ.get("NAHLED_OPEN", "1") != "0":
        threading.Timer(0.4, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever(poll_interval=0.5)
    except KeyboardInterrupt:
        print("\nNahled je ukonceny.", flush=True)
        server.server_close()
        raise SystemExit(0)


if __name__ == "__main__":
    main()
