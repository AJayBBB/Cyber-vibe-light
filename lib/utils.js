"use strict";

const {
  DEFAULT_CONFIG,
  DEFAULT_EDGE_THICKNESS,
  DEFAULT_HOOK_PATH,
  DEFAULT_HOST,
  DEFAULT_PORT,
  LIGHTING_MODES,
  MAX_EDGE_THICKNESS,
  MIN_EDGE_THICKNESS,
  PROVIDERS,
  PROVIDER_ORDER,
  STATUS,
  STATUS_META,
  STATUS_THEME_KEY,
  TOOLBAR_COLLAPSED_SIZE,
  TOOLBAR_EXPANDED_WIDTH,
  TOOLBAR_HEIGHT,
  TOOLBAR_TOP_MARGIN,
} = require("./constants");

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function isPlainObject(value) {
  return Object.prototype.toString.call(value) === "[object Object]";
}

function deepMerge(base, override) {
  if (!isPlainObject(base) || !isPlainObject(override)) {
    return override === undefined ? clone(base) : clone(override);
  }

  const result = clone(base);
  Object.keys(override).forEach((key) => {
    const nextValue = override[key];
    if (nextValue === undefined) {
      return;
    }
    if (isPlainObject(result[key]) && isPlainObject(nextValue)) {
      result[key] = deepMerge(result[key], nextValue);
      return;
    }
    result[key] = clone(nextValue);
  });
  return result;
}

function sanitizeHexColor(input, fallback) {
  if (typeof input !== "string") {
    return fallback;
  }

  const value = input.trim().toUpperCase();
  if (/^#[0-9A-F]{6}$/.test(value)) {
    return value;
  }

  return fallback;
}

function sanitizePort(input, fallback) {
  const numeric = Number.parseInt(input, 10);
  if (!Number.isInteger(numeric) || numeric < 1 || numeric > 65535) {
    return fallback;
  }
  return numeric;
}

function sanitizePath(input, fallback) {
  if (typeof input !== "string") {
    return fallback;
  }
  const value = input.trim();
  if (!value) {
    return fallback;
  }
  return value.startsWith("/") ? value : "/" + value;
}

function sanitizeHost(input, fallback) {
  if (typeof input !== "string") {
    return fallback;
  }
  const value = input.trim();
  return value || fallback;
}

function sanitizeThickness(input, fallback) {
  const numeric = Number.parseInt(input, 10);
  if (!Number.isInteger(numeric)) {
    return fallback;
  }
  return Math.min(MAX_EDGE_THICKNESS, Math.max(MIN_EDGE_THICKNESS, numeric));
}

function sanitizeLightingMode(input, fallback) {
  const value = typeof input === "string" ? input.trim() : "";
  return Object.values(LIGHTING_MODES).includes(value) ? value : fallback;
}

function sanitizeProviderId(input, fallback) {
  const value = typeof input === "string" ? input.trim() : "";
  return Object.prototype.hasOwnProperty.call(PROVIDERS, value) ? value : fallback;
}

function sanitizeProviderTheme(theme, fallback) {
  const next = {};
  next.idle = sanitizeHexColor(theme && theme.idle, fallback.idle);
  next.thinking = sanitizeHexColor(theme && theme.thinking, fallback.thinking);
  next.input = sanitizeHexColor(theme && theme.input, fallback.input);
  next.error = sanitizeHexColor(theme && theme.error, fallback.error);
  return next;
}

function sanitizeProvidersTheme(input) {
  const next = {};
  PROVIDER_ORDER.forEach((providerId) => {
    next[providerId] = sanitizeProviderTheme(
      input && input[providerId],
      DEFAULT_CONFIG.providers[providerId]
    );
  });
  return next;
}

function sanitizeConfig(input) {
  const merged = deepMerge(DEFAULT_CONFIG, input || {});
  return {
    hook: {
      host: sanitizeHost(merged.hook.host, DEFAULT_HOST),
      port: sanitizePort(merged.hook.port, DEFAULT_PORT),
      path: sanitizePath(merged.hook.path, DEFAULT_HOOK_PATH),
    },
    lighting: {
      edgeThickness: sanitizeThickness(
        merged.lighting && merged.lighting.edgeThickness,
        DEFAULT_EDGE_THICKNESS
      ),
      animationMode: sanitizeLightingMode(
        merged.lighting && merged.lighting.animationMode,
        DEFAULT_CONFIG.lighting.animationMode
      ),
    },
    provider: {
      active: sanitizeProviderId(
        merged.provider && merged.provider.active,
        DEFAULT_CONFIG.provider.active
      ),
    },
    providers: sanitizeProvidersTheme(merged.providers),
  };
}

function buildHookUrl(config) {
  return "http://" + config.hook.host + ":" + config.hook.port + config.hook.path;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function getProviderMeta(providerId) {
  return PROVIDERS[providerId] || PROVIDERS[DEFAULT_CONFIG.provider.active];
}

function getStatusMeta(status) {
  return STATUS_META[status] || STATUS_META[STATUS.idle];
}

function getActiveTheme(config, providerId) {
  const resolvedProviderId = sanitizeProviderId(
    providerId,
    config && config.provider ? config.provider.active : DEFAULT_CONFIG.provider.active
  );
  return config.providers[resolvedProviderId];
}

function getVisualMeta(config, visualState) {
  const status = visualState && visualState.status ? visualState.status : STATUS.idle;
  const statusMeta = getStatusMeta(status);
  const themeKey = STATUS_THEME_KEY[status] || "idle";
  const theme = getActiveTheme(config, visualState && visualState.providerId);
  const color = theme[themeKey];
  return {
    label: statusMeta.label,
    behavior: statusMeta.behavior,
    color,
    glow: hexToGlow(color, status === STATUS.error ? 0.95 : 0.9),
  };
}

function hexToGlow(hexColor, alpha) {
  const match = /^#?([0-9A-F]{6})$/i.exec(hexColor);
  if (!match) {
    return "rgba(255,255,255," + alpha + ")";
  }
  const value = match[1];
  const red = Number.parseInt(value.slice(0, 2), 16);
  const green = Number.parseInt(value.slice(2, 4), 16);
  const blue = Number.parseInt(value.slice(4, 6), 16);
  return "rgba(" + red + ", " + green + ", " + blue + ", " + alpha + ")";
}

function normalizeKeyword(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function searchEventCandidate(payload) {
  if (payload == null) {
    return "";
  }

  if (typeof payload === "string") {
    return payload;
  }

  if (Array.isArray(payload)) {
    for (let index = 0; index < payload.length; index += 1) {
      const candidate = searchEventCandidate(payload[index]);
      if (candidate) {
        return candidate;
      }
    }
    return "";
  }

  if (!isPlainObject(payload)) {
    return "";
  }

  const directKeys = [
    "state",
    "status",
    "event",
    "type",
    "phase",
    "name",
    "action",
    "signal",
    "kind",
  ];

  for (let index = 0; index < directKeys.length; index += 1) {
    const value = payload[directKeys[index]];
    if (typeof value === "string" && value.trim()) {
      return value;
    }
  }

  const nestedKeys = ["data", "payload", "detail", "meta", "context"];
  for (let index = 0; index < nestedKeys.length; index += 1) {
    const candidate = searchEventCandidate(payload[nestedKeys[index]]);
    if (candidate) {
      return candidate;
    }
  }

  return "";
}

function inferProviderId(payload) {
  const candidates = [];
  if (payload && typeof payload === "object") {
    candidates.push(payload.provider);
    candidates.push(payload.source && payload.source.app);
    candidates.push(payload.source && payload.source.sender);
    candidates.push(payload.client);
    candidates.push(payload.tool);
  }

  for (let index = 0; index < candidates.length; index += 1) {
    const value = normalizeKeyword(candidates[index]);
    if (!value) {
      continue;
    }
    for (let providerIndex = 0; providerIndex < PROVIDER_ORDER.length; providerIndex += 1) {
      const providerId = PROVIDER_ORDER[providerIndex];
      const provider = PROVIDERS[providerId];
      const matched = provider.sourceHints.some((hint) => value.includes(hint));
      if (matched) {
        return providerId;
      }
    }
  }

  return DEFAULT_CONFIG.provider.active;
}

function mapKeywordToStatus(keyword) {
  const value = normalizeKeyword(keyword);
  if (!value) {
    return STATUS.idle;
  }

  const bucketMap = [
    {
      status: STATUS.error,
      patterns: ["error", "failed", "failure", "denied", "panic", "exception", "fatal"],
    },
    {
      status: STATUS.approval,
      patterns: [
        "approval",
        "approve",
        "approved",
        "confirm",
        "confirmed",
        "permission",
        "requires_action",
        "needs_action",
        "input",
        "needs_input",
        "user_input",
      ],
    },
    {
      status: STATUS.thinking,
      patterns: [
        "thinking",
        "processing",
        "running",
        "working",
        "busy",
        "streaming",
        "responding",
        "analyzing",
        "analysis",
      ],
    },
    {
      status: STATUS.idle,
      patterns: ["idle", "done", "completed", "complete", "success", "ready", "stop", "stopped"],
    },
  ];

  for (let bucketIndex = 0; bucketIndex < bucketMap.length; bucketIndex += 1) {
    const bucket = bucketMap[bucketIndex];
    const matched = bucket.patterns.some((pattern) => value === pattern || value.includes(pattern));
    if (matched) {
      return bucket.status;
    }
  }

  return STATUS.idle;
}

function normalizeHookPayload(payload) {
  const candidate = searchEventCandidate(payload);
  const status = mapKeywordToStatus(candidate);
  const providerId = inferProviderId(payload);

  return {
    sourceEvent: candidate || "idle",
    status,
    label: getStatusMeta(status).label,
    providerId,
    payload: payload == null ? {} : payload,
  };
}

function buildDefaultDisplayMetrics() {
  return {
    bounds: { x: 0, y: 0, width: 1440, height: 900 },
    workArea: { x: 0, y: 24, width: 1440, height: 876 },
  };
}

function normalizeDisplayMetrics(display) {
  const fallback = buildDefaultDisplayMetrics();
  if (!display || !display.bounds) {
    return fallback;
  }

  return {
    bounds: display.bounds,
    workArea: display.workArea || display.bounds,
  };
}

function getDisplayMetrics(utoolsApi) {
  if (!utoolsApi || typeof utoolsApi.getCursorScreenPoint !== "function") {
    return buildDefaultDisplayMetrics();
  }

  try {
    const cursor = utoolsApi.getCursorScreenPoint();
    const display = utoolsApi.getDisplayNearestPoint(cursor);
    return normalizeDisplayMetrics(display);
  } catch (error) {
    return buildDefaultDisplayMetrics();
  }
}

function getDisplayBounds(utoolsApi) {
  return getDisplayMetrics(utoolsApi).bounds;
}

function buildOverlayBounds(displayInput, edgeThickness) {
  const requestedThickness = sanitizeThickness(edgeThickness, DEFAULT_EDGE_THICKNESS);
  const metrics = normalizeDisplayMetrics(
    displayInput && displayInput.bounds ? displayInput : { bounds: displayInput, workArea: displayInput }
  );
  const bounds = metrics.bounds;
  const maxClosedThickness = Math.max(1, Math.floor(Math.min(bounds.width, bounds.height) / 2));
  const thickness = Math.min(requestedThickness, maxClosedThickness);
  const verticalHeight = Math.max(0, bounds.height - thickness * 2);

  return {
    top: {
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: thickness,
    },
    right: {
      x: bounds.x + bounds.width - thickness,
      y: bounds.y + thickness,
      width: thickness,
      height: verticalHeight,
    },
    bottom: {
      x: bounds.x,
      y: bounds.y + bounds.height - thickness,
      width: bounds.width,
      height: thickness,
    },
    left: {
      x: bounds.x,
      y: bounds.y + thickness,
      width: thickness,
      height: verticalHeight,
    },
  };
}

function buildToolbarBounds(displayInput, centerPoint, expanded) {
  const metrics = normalizeDisplayMetrics(
    displayInput && displayInput.bounds ? displayInput : { bounds: displayInput, workArea: displayInput }
  );
  const bounds = metrics.bounds;
  const workArea = metrics.workArea;
  const width = expanded ? TOOLBAR_EXPANDED_WIDTH : TOOLBAR_COLLAPSED_SIZE;
  const height = expanded ? TOOLBAR_HEIGHT : TOOLBAR_COLLAPSED_SIZE;
  const fallbackCenter = {
    x: workArea.x + Math.round(workArea.width / 2),
    y: workArea.y + TOOLBAR_TOP_MARGIN + Math.round(height / 2),
  };
  const resolvedCenter =
    centerPoint && Number.isFinite(centerPoint.x) && Number.isFinite(centerPoint.y)
      ? centerPoint
      : fallbackCenter;

  return {
    x: clamp(
      Math.round(resolvedCenter.x - width / 2),
      bounds.x,
      bounds.x + bounds.width - width
    ),
    y: clamp(
      Math.round(resolvedCenter.y - height / 2),
      workArea.y,
      bounds.y + bounds.height - height
    ),
    width,
    height,
  };
}

module.exports = {
  buildHookUrl,
  buildDefaultDisplayMetrics,
  buildOverlayBounds,
  buildToolbarBounds,
  clamp,
  clone,
  deepMerge,
  getDisplayMetrics,
  getActiveTheme,
  getDisplayBounds,
  getProviderMeta,
  getStatusMeta,
  getVisualMeta,
  normalizeHookPayload,
  sanitizeConfig,
  sanitizeHexColor,
  sanitizeHost,
  sanitizeLightingMode,
  sanitizePath,
  sanitizePort,
  sanitizeProviderId,
  sanitizeThickness,
};
