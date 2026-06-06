const HOOK_URL = "http://127.0.0.1:3030/hook";

async function send(status, eventType) {
  try {
    await fetch(HOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider: "opencode",
        status,
        event: eventType,
      }),
    });
  } catch {
    // Vibe Light may be closed; keep OpenCode hooks non-blocking.
  }
}

export const VibeLightPlugin = async () => {
  return {
    "tool.execute.before": async () => {
      await send("thinking", "tool.execute.before");
    },
    event: async ({ event }) => {
      if (event.type === "permission.asked") {
        await send("approval", event.type);
        return;
      }

      if (event.type === "session.idle") {
        await send("idle", event.type);
        return;
      }

      if (event.type === "session.error") {
        await send("error", event.type);
      }
    },
  };
};
