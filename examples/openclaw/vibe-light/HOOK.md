---
name: vibe-light
description: "Send OpenClaw lifecycle events to the Vibe Light hook server"
metadata:
  { "openclaw": { "emoji": "light", "events": ["command:new", "command:reset", "agent:bootstrap", "session:error"] } }
---

# Vibe Light Hook

Sends OpenClaw lifecycle events to `http://127.0.0.1:3030/hook` so Vibe Light can show `idle`, `thinking`, `approval`, and `error` states.
