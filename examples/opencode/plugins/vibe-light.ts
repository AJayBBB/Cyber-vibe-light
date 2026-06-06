const HOOK_URL = "http://127.0.0.1:3030/hook";

async function send(status: "idle" | "thinking" | "approval" | "error", event: string) {
  await fetch(HOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      provider: "opencode",
      status,
      event,
    }),
  }).catch(() => {});
}

export const VibeLightPlugin = async () => {
  return {
    "tool.execute.before": async () => {
      await send("thinking", "tool.execute.before");
    },
    "tool.execute.after": async () => {
      await send("idle", "tool.execute.after");
    },
    event: async ({ event }: { event: { type?: string } }) => {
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

export default VibeLightPlugin;
