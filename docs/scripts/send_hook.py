#!/usr/bin/env python3
"""Send a single Vibe Light hook event."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path
from urllib.error import URLError

if __package__ in {None, ""}:
    sys.path.append(str(Path(__file__).resolve().parent))
    from hook_client import (  # type: ignore
        DEFAULT_HOOK_URL,
        VALID_PROVIDERS,
        VALID_STATUSES,
        build_payload,
        dumps_pretty,
        load_json,
        send_payload,
    )
else:
    from .hook_client import DEFAULT_HOOK_URL, VALID_PROVIDERS, VALID_STATUSES, build_payload, dumps_pretty, load_json, send_payload


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Send a Vibe Light hook payload to a local or remote endpoint.")
    parser.add_argument("--url", default=DEFAULT_HOOK_URL, help="Hook URL to receive the POST request.")
    parser.add_argument("--status", choices=VALID_STATUSES, help="Status to generate when no payload file is provided.")
    parser.add_argument("--provider", choices=VALID_PROVIDERS, default="codex", help="Provider identifier for generated payloads.")
    parser.add_argument("--payload-file", help="Path to a JSON payload file. Overrides generated payload content.")
    parser.add_argument("--message", help="Optional message override when generating a payload from --status.")
    parser.add_argument("--session-id", default="demo-session", help="Session identifier included in the payload.")
    parser.add_argument("--sequence", type=int, help="Optional sequence number for the payload context.")
    parser.add_argument("--sender", default="python-test-sender", help="Value for source.sender in generated payloads.")
    parser.add_argument("--timeout", type=float, default=5.0, help="Request timeout in seconds.")
    parser.add_argument("--print-only", action="store_true", help="Print the payload without sending it.")
    return parser.parse_args()


def resolve_payload(args: argparse.Namespace) -> dict:
    if args.payload_file:
        return load_json(args.payload_file)

    if not args.status:
        raise SystemExit("Either --status or --payload-file is required.")

    return build_payload(
        args.status,
        provider=args.provider,
        message=args.message,
        session_id=args.session_id,
        sequence=args.sequence,
        sender=args.sender,
    )


def main() -> int:
    args = parse_args()
    payload = resolve_payload(args)

    print(dumps_pretty(payload))

    if args.print_only:
        return 0

    try:
        response = send_payload(payload, url=args.url, timeout=args.timeout)
    except URLError as error:
        reason = getattr(error, "reason", error)
        print(f"POST {args.url} failed: {reason}", file=sys.stderr)
        print(
            "Hint: confirm the uTools plugin is open, click '启动监听', and verify the Hook IP/port/path in the panel.",
            file=sys.stderr,
        )
        return 1

    print(f"POST {args.url} -> HTTP {response['status_code']}")
    if response["body"]:
        print(response["body"])
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
