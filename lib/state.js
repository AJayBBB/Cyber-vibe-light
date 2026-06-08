"use strict";

const { DEFAULT_CONFIG, STATUS, STORAGE_KEYS } = require("./constants");
const { buildHookUrl, clone, deepMerge, sanitizeConfig } = require("./utils");

function createStore() {
  let storageApi = null;
  const subscribers = new Set();
  let persistedConfig = sanitizeConfig(DEFAULT_CONFIG);
  let state = buildInitialState(persistedConfig);

  function buildInitialState(config) {
    return {
      config,
      visual: {
        status: STATUS.idle,
        sourceEvent: "idle",
        label: "空闲",
        providerId: config.provider.active,
        updatedAt: new Date().toISOString(),
      },
      server: {
        running: false,
        host: config.hook.host,
        port: config.hook.port,
        path: config.hook.path,
        url: buildHookUrl(config),
        error: "",
      },
      windows: {
        overlaysVisible: false,
        toolbarVisible: false,
      },
      lastHookPayload: null,
    };
  }

  function notify() {
    const snapshot = clone(state);
    subscribers.forEach((subscriber) => {
      try {
        subscriber(snapshot);
      } catch (error) {
        console.error("[vibe-light] subscriber failed", error);
      }
    });
  }

  function persistConfig() {
    if (!storageApi || typeof storageApi.setItem !== "function") {
      return;
    }

    try {
      storageApi.setItem(STORAGE_KEYS.config, persistedConfig);
    } catch (error) {
      console.error("[vibe-light] persist config failed", error);
    }
  }

  function updateServerFromConfig() {
    state.server.host = persistedConfig.hook.host;
    state.server.port = persistedConfig.hook.port;
    state.server.path = persistedConfig.hook.path;
    state.server.url = buildHookUrl(persistedConfig);
  }

  return {
    init(utoolsApi) {
      storageApi = utoolsApi && utoolsApi.dbStorage ? utoolsApi.dbStorage : null;
      if (storageApi && typeof storageApi.getItem === "function") {
        try {
          const saved = storageApi.getItem(STORAGE_KEYS.config);
          if (saved) {
            persistedConfig = sanitizeConfig(saved);
          }
        } catch (error) {
          console.error("[vibe-light] load config failed", error);
        }
      }
      state = buildInitialState(persistedConfig);
      notify();
      return clone(state);
    },

    getState() {
      return clone(state);
    },

    getConfig() {
      return clone(persistedConfig);
    },

    saveConfig(partialConfig) {
      persistedConfig = sanitizeConfig(deepMerge(persistedConfig, partialConfig || {}));
      state.config = clone(persistedConfig);
      updateServerFromConfig();

      // 始终同步 providerId，确保切换 provider 时颜色立即更新
      state.visual.providerId = persistedConfig.provider.active;

      persistConfig();
      notify();
      return clone(persistedConfig);
    },

    setVisual(visualState, rawPayload) {
      state.visual = {
        status: visualState.status,
        sourceEvent: visualState.sourceEvent,
        label: visualState.label,
        providerId: visualState.providerId || state.config.provider.active,
        updatedAt: new Date().toISOString(),
      };
      state.lastHookPayload = rawPayload == null ? null : clone(rawPayload);
      notify();
      return clone(state.visual);
    },

    patchServer(patch) {
      state.server = deepMerge(state.server, patch || {});
      notify();
      return clone(state.server);
    },

    patchWindows(patch) {
      state.windows = deepMerge(state.windows, patch || {});
      notify();
      return clone(state.windows);
    },

    resetRuntime() {
      state.visual = {
        status: STATUS.idle,
        sourceEvent: "idle",
        label: "空闲",
        providerId: state.config.provider.active,
        updatedAt: new Date().toISOString(),
      };
      state.server.running = false;
      state.server.error = "";
      state.windows = {
        overlaysVisible: false,
        toolbarVisible: false,
      };
      state.lastHookPayload = null;
      updateServerFromConfig();
      notify();
    },

    resetConfig() {
      persistedConfig = sanitizeConfig(DEFAULT_CONFIG);
      state.config = clone(persistedConfig);
      state.visual.providerId = persistedConfig.provider.active;
      updateServerFromConfig();
      persistConfig();
      notify();
      return clone(persistedConfig);
    },

    subscribe(listener) {
      if (typeof listener !== "function") {
        return function noop() {};
      }

      subscribers.add(listener);
      listener(clone(state));
      return function unsubscribe() {
        subscribers.delete(listener);
      };
    },
  };
}

module.exports = createStore();
