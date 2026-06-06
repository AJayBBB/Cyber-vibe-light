#!/usr/bin/env python3
"""Replay a status sequence for Vibe Light hook consumers."""

from __future__ import annotations

import argparse
import sys
import time
from pathlib import Path

if __package__ in {None, ""}:
    sys.path.append(str(Path(__file__).resolve().parent))
    from hook_client import DEFAULT_HOOK_URL, VALID_PROVIDERS, build_payload, send_payload  # type: ignore
else:
    from .hook_client import DEFAULT_HOOK_URL, VALID_PROVIDERS, build_payload, send_payload


SEQUENCE = (
    ("idle", "Listener is online and waiting for work."),
    ("thinking", "A task started and the light should animate."),
    ("approval", "Manual confirmation is needed before continuing."),
    ("error", "The workflow stopped on a simulated error."),
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Replay idle -> thinking -> approval -> error hook events in order.")
    parser.add_argument("--url", default=DEFAULT_HOOK_URL, help="Hook URL to receive the POST requests.")
    parser.add_argument("--delay", type=float, default=1.5, help="Delay in seconds between events.")
    parser.add_argument("--provider", choices=VALID_PROVIDERS, default="codex", help="Provider identifier shared across the sequence.")
    parser.add_argument("--session-id", default="demo-sequence", help="Session identifier shared across the sequence.")
    parser.add_argument("--timeout", type=float, default=5.0, help="Request timeout in seconds.")
    return parser.parse_args()


def main() -> int:
    args = parse_args()

    for index, (status, message) in enumerate(SEQUENCE, start=1):
        payload = build_payload(
            status,
            provider=args.provider,
            message=message,
            session_id=args.session_id,
            sequence=index,
            sender="python-demo-sequence",
        )
        response = send_payload(payload, url=args.url, timeout=args.timeout)
        print(f"[{index}/{len(SEQUENCE)}] {status} -> HTTP {response['status_code']}")
        time.sleep(args.delay)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
