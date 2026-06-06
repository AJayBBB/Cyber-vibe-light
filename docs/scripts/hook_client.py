"""Utilities for building and sending Vibe Light hook payloads."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib import request

DEFAULT_HOOK_URL = "http://127.0.0.1:3030/hook"
DEFAULT_VERSION = "2026-06-04"
DEFAULT_EVENT = "status_changed"
VALID_STATUSES = ("idle", "thinking", "approval", "error")
VALID_PROVIDERS = ("codex", "claude_code", "opencode", "gemini", "openclaw", "hermes")

DEFAULT_MESSAGES = {
    "idle": "Vibe Light is idle and waiting for the next task.",
    "thinking": "Vibe Light is processing a task update.",
    "approval": "Vibe Light needs manual approval to continue.",
    "error": "Vibe Light reported an error while processing the task.",
}

DEFAULT_STATUS_PAYLOADS = {
    "idle": {
        "phase": "standby",
        "active_task": None,
        "hint": "Safe to dim the desktop light.",
    },
    "thinking": {
        "phase": "processing",
        "progress_text": "Analyzing the next step",
        "hint": "Keep the ambient light animated.",
    },
    "approval": {
        "phase": "blocked",
        "approval": {
            "required": True,
            "title": "Confirm the next action",
            "description": "Waiting for a user decision before proceeding.",
        },
    },
    "error": {
        "phase": "failed",
        "error": {
            "code": "hook_delivery_failed",
            "retryable": False,
            "detail": "The upstream workflow stopped after a simulated failure.",
        },
    },
}


def utc_now_iso() -> str:
    """Return an ISO-8601 UTC timestamp with a Z suffix."""
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def build_payload(
    status: str,
    *,
    provider: str = "codex",
    message: str | None = None,
    session_id: str = "demo-session",
    sequence: int | None = None,
    timestamp: str | None = None,
    sender: str = "python-test-sender",
    payload: dict[str, Any] | None = None,
    extra: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Build a hook payload using the current compatibility contract."""
    if status not in VALID_STATUSES:
        raise ValueError(f"Unsupported status: {status!r}. Expected one of {VALID_STATUSES}.")
    if provider not in VALID_PROVIDERS:
        raise ValueError(f"Unsupported provider: {provider!r}. Expected one of {VALID_PROVIDERS}.")

    body: dict[str, Any] = {
        "version": DEFAULT_VERSION,
        "event": DEFAULT_EVENT,
        "status": status,
        "timestamp": timestamp or utc_now_iso(),
        "message": message or DEFAULT_MESSAGES[status],
        "source": {
            "app": provider,
            "sender": sender,
            "transport": "http",
        },
        "context": {
            "session_id": session_id,
        },
        "payload": dict(DEFAULT_STATUS_PAYLOADS[status]),
    }

    if sequence is not None:
        body["context"]["sequence"] = sequence

    if payload:
        body["payload"].update(payload)

    if extra:
        body.update(extra)

    return body


def load_json(path: str | Path) -> dict[str, Any]:
    """Load a JSON payload from disk."""
    return json.loads(Path(path).read_text(encoding="utf-8"))


def dumps_pretty(payload: dict[str, Any]) -> str:
    """Serialize JSON for logs or fixture generation."""
    return json.dumps(payload, ensure_ascii=False, indent=2, sort_keys=True)


def send_payload(
    payload: dict[str, Any],
    *,
    url: str = DEFAULT_HOOK_URL,
    timeout: float = 5.0,
) -> dict[str, Any]:
    """POST a JSON payload to the configured hook endpoint."""
    data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = request.Request(
        url=url,
        method="POST",
        data=data,
        headers={
            "Content-Type": "application/json; charset=utf-8",
            "Accept": "application/json",
        },
    )

    with request.urlopen(req, timeout=timeout) as response:
        raw_body = response.read()
        body_text = raw_body.decode("utf-8", errors="replace")
        return {
            "status_code": response.status,
            "body": body_text,
            "headers": dict(response.headers.items()),
        }
