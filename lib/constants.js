"use strict";

const DEFAULT_HOST = "127.0.0.1";
const DEFAULT_PORT = 3030;
const DEFAULT_HOOK_PATH = "/hook";
const DEFAULT_EDGE_THICKNESS = 18;
const MIN_EDGE_THICKNESS = 5;
const MAX_EDGE_THICKNESS = 30;
const TOOLBAR_HEIGHT = 56;
const TOOLBAR_COLLAPSED_SIZE = 56;  // 固定使用展开高度，移除缩小状态
const TOOLBAR_EXPANDED_WIDTH = 200;
const TOOLBAR_TOP_MARGIN = 12;

const STORAGE_KEYS = {
  config: "vibe-light/config",
};

const STATUS = {
  idle: "idle",
  thinking: "thinking",
  approval: "approval",
  error: "error",
};

const STATUS_THEME_KEY = {
  [STATUS.idle]: "idle",
  [STATUS.thinking]: "thinking",
  [STATUS.approval]: "input",
  [STATUS.error]: "error",
};

const STATUS_META = {
  [STATUS.idle]: {
    label: "空闲",
    behavior: "steady",
  },
  [STATUS.thinking]: {
    label: "思考中",
    behavior: "steady",
  },
  [STATUS.approval]: {
    label: "等待输入",
    behavior: "steady",
  },
  [STATUS.error]: {
    label: "报错",
    behavior: "blink",
  },
};

const LIGHTING_MODES = {
  breathe: "breathe",
  solid: "solid",
  snake: "snake",
};

const PROVIDERS = {
  codex: {
    id: "codex",
    label: "Codex",
    sourceHints: ["codex", "openai"],
  },
  claude_code: {
    id: "claude_code",
    label: "Claude Code",
    sourceHints: ["claude code", "claude-code", "claude", "anthropic"],
  },
  opencode: {
    id: "opencode",
    label: "OpenCode",
    sourceHints: ["opencode", "open code"],
  },
  gemini: {
    id: "gemini",
    label: "Gemini",
    sourceHints: ["gemini", "google gemini"],
  },
  openclaw: {
    id: "openclaw",
    label: "Openclaw",
    sourceHints: ["openclaw", "open claw"],
  },
  hermes: {
    id: "hermes",
    label: "Hermes",
    sourceHints: ["hermes"],
  },
};

const PROVIDER_ORDER = ["codex", "claude_code", "opencode", "gemini", "openclaw", "hermes"];

const CHANNELS = {
  visualState: "vibe-light:visual-state",
  visualStateRequest: "vibe-light:visual-state-request",
  toolbarClose: "vibe-light:toolbar-close",
  toolbarControl: "vibe-light:toolbar-control",
};

const WINDOW_NAMES = {
  overlay: "vibe-light-overlay",
  toolbar: "vibe-light-toolbar",
};

const WINDOW_SIDES = ["top", "right", "bottom", "left"];

const DEFAULT_CONFIG = {
  hook: {
    host: DEFAULT_HOST,
    port: DEFAULT_PORT,
    path: DEFAULT_HOOK_PATH,
  },
  lighting: {
    edgeThickness: DEFAULT_EDGE_THICKNESS,
    animationMode: LIGHTING_MODES.breathe,
  },
  provider: {
    active: "codex",
  },
  providers: {
    codex: {
      idle: "#2DD4FF",
      thinking: "#FF61C8",
      input: "#3DDC84",
      error: "#FF4D5F",
    },
    claude_code: {
      idle: "#C58B3F",
      thinking: "#8E7CFF",
      input: "#5FD0A5",
      error: "#FF5A68",
    },
    opencode: {
      idle: "#2DD4FF",
      thinking: "#FF9A3C",
      input: "#98F871",
      error: "#FF5C7A",
    },
    gemini: {
      idle: "#4285F4",
      thinking: "#FBBC04",
      input: "#34A853",
      error: "#EA4335",
    },
    openclaw: {
      idle: "#00B8A9",
      thinking: "#7C4DFF",
      input: "#F9C74F",
      error: "#F94144",
    },
    hermes: {
      idle: "#D4AF37",
      thinking: "#7A5CFF",
      input: "#2EC4B6",
      error: "#E71D36",
    },
  },
};

module.exports = {
  CHANNELS,
  DEFAULT_CONFIG,
  DEFAULT_EDGE_THICKNESS,
  DEFAULT_HOST,
  DEFAULT_HOOK_PATH,
  DEFAULT_PORT,
  LIGHTING_MODES,
  MAX_EDGE_THICKNESS,
  MIN_EDGE_THICKNESS,
  PROVIDERS,
  PROVIDER_ORDER,
  STATUS,
  STATUS_META,
  STATUS_THEME_KEY,
  STORAGE_KEYS,
  TOOLBAR_COLLAPSED_SIZE,
  TOOLBAR_EXPANDED_WIDTH,
  TOOLBAR_HEIGHT,
  TOOLBAR_TOP_MARGIN,
  WINDOW_NAMES,
  WINDOW_SIDES,
};
