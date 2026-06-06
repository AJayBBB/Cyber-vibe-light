type OpenClawEvent = {
  type?: string;
  action?: string;
};

const statusMap: Record<string, "idle" | "thinking" | "approval" | "error"> = {
  "command:new": "idle",
  "command:reset": "idle",
  "agent:bootstrap": "thinking",
  "permission:asked": "approval",
  "session:error": "error",
};

const handler = async (event: OpenClawEvent) => {
  const eventName = [event.type, event.action].filter(Boolean).join(":") || "unknown";
  const status = statusMap[eventName] || "idle";

  await fetch("http://127.0.0.1:3030/hook", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      provider: "openclaw",
      status,
      event: eventName,
    }),
  }).catch(() => {});
};

export default handler;
