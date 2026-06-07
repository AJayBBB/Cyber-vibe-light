from __future__ import annotations

import json
import sys
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
for scripts_dir in (ROOT / "docs" / "scripts", ROOT / "examples" / "scripts"):
    if scripts_dir.exists():
        sys.path.append(str(scripts_dir))

from hook_client import build_payload, send_payload  # type: ignore  # noqa: E402


class RecordingHandler(BaseHTTPRequestHandler):
    last_request: dict | None = None

    def do_POST(self) -> None:  # noqa: N802
        content_length = int(self.headers.get("Content-Length", "0"))
        payload = json.loads(self.rfile.read(content_length).decode("utf-8"))
        RecordingHandler.last_request = {
            "path": self.path,
            "headers": dict(self.headers.items()),
            "payload": payload,
        }

        body = json.dumps({"ok": True, "received_status": payload.get("status")}).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format: str, *args: object) -> None:
        return


class HookClientTests(unittest.TestCase):
    def test_build_payload_contains_contract_fields(self) -> None:
        payload = build_payload("approval", provider="claude_code", session_id="session-42", sequence=3)

        self.assertEqual(payload["status"], "approval")
        self.assertEqual(payload["event"], "status_changed")
        self.assertEqual(payload["context"]["session_id"], "session-42")
        self.assertEqual(payload["context"]["sequence"], 3)
        self.assertEqual(payload["source"]["app"], "claude_code")
        self.assertTrue(payload["payload"]["approval"]["required"])

    def test_build_payload_rejects_unknown_status(self) -> None:
        with self.assertRaises(ValueError):
            build_payload("unsupported-status")

    def test_send_payload_posts_json(self) -> None:
        server = ThreadingHTTPServer(("127.0.0.1", 0), RecordingHandler)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()

        try:
            url = f"http://127.0.0.1:{server.server_address[1]}/hook"
            payload = build_payload("thinking", session_id="session-send", sequence=2)
            response = send_payload(payload, url=url, timeout=3.0)

            self.assertEqual(response["status_code"], 200)
            self.assertIsNotNone(RecordingHandler.last_request)
            assert RecordingHandler.last_request is not None
            self.assertEqual(RecordingHandler.last_request["path"], "/hook")
            self.assertEqual(RecordingHandler.last_request["payload"]["status"], "thinking")
            self.assertIn("application/json", RecordingHandler.last_request["headers"]["Content-Type"])
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=1.0)


if __name__ == "__main__":
    unittest.main()
