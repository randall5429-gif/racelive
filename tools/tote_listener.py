from __future__ import annotations

import argparse
from datetime import datetime
from pathlib import Path
import socket
import sys
import urllib.error
import urllib.request
import json


STX = "\x02"
ETX = "\x03"


class SdlBuffer:
    def __init__(self):
        self.text = ""

    def feed(self, raw: bytes) -> list[str]:
        self.text += raw.decode("latin1", errors="ignore")
        messages = []

        while True:
            start = self.text.find(STX)
            if start < 0:
                # Keep only a small tail in case STX arrives split across reads.
                self.text = self.text[-8:]
                return messages
            end = self.text.find(ETX, start + 1)
            if end < 0:
                self.text = self.text[start:]
                return messages
            messages.append(self.text[start:end + 1])
            self.text = self.text[end + 1:]


def post_ingest(server_url: str, message: str, apply: bool) -> dict:
    url = server_url.rstrip("/") + "/api/tote/ingest"
    payload = json.dumps({"text": message, "apply": apply}).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=5) as res:
        return json.loads(res.read().decode("utf-8"))


def append_log(path: Path, peer: tuple[str, int], message: str, apply: bool):
    path.parent.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    visible = message.replace(STX, "<STX>").replace(ETX, "<ETX>")
    with path.open("a", encoding="utf-8") as f:
        f.write(f"[{stamp}] peer={peer[0]}:{peer[1]} apply={int(apply)} {visible}\n")


def serve(host: str, port: int, server_url: str, apply: bool, log_path: Path):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as srv:
        srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        srv.bind((host, port))
        srv.listen(5)
        print(f"Listening for SDL on {host}:{port}")
        print(f"Forwarding to {server_url.rstrip('/')}/api/tote/ingest apply={apply}")
        print(f"Raw log: {log_path}")

        while True:
            conn, peer = srv.accept()
            with conn:
                print(f"Connected: {peer[0]}:{peer[1]}")
                buf = SdlBuffer()
                while True:
                    data = conn.recv(4096)
                    if not data:
                        print(f"Disconnected: {peer[0]}:{peer[1]}")
                        break
                    for message in buf.feed(data):
                        append_log(log_path, peer, message, apply)
                        try:
                            result = post_ingest(server_url, message, apply)
                            summary = result.get("summary") or {}
                            types = summary.get("types") or {}
                            applied = result.get("applied")
                            print(f"SDL {types} applied={applied}")
                        except (urllib.error.URLError, TimeoutError, OSError) as exc:
                            print(f"POST failed: {exc}", file=sys.stderr)


def main():
    parser = argparse.ArgumentParser(description="Listen for Sportech SDL tote messages and send them to RSTC graphics.")
    parser.add_argument("--host", default="0.0.0.0", help="Listen address. Default: 0.0.0.0")
    parser.add_argument("--port", type=int, default=5002, help="Listen port. Default: 5002")
    parser.add_argument("--server", default="http://127.0.0.1:8000", help="Flask server URL.")
    parser.add_argument("--apply", action="store_true", help="Write parsed tote data into graphics CSVs.")
    parser.add_argument("--log", default="data/tote_raw.log", help="Raw SDL log file path.")
    args = parser.parse_args()

    serve(args.host, args.port, args.server, args.apply, Path(args.log))


if __name__ == "__main__":
    main()
