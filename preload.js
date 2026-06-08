"use strict";

const { contextBridge, ipcRenderer, shell } = require("electron");
const { STATUS } = require("./lib/constants");
const ipc = require("./lib/ipc");
const server = require("./lib/server");
const stateStore = require("./lib/state");
const windowManager = require("./lib/windows");
const { getStatusMeta } = require("./lib/utils");

const utoolsApi = globalThis.utools || (typeof window !== "undefined" ? window.utools : null);
const windowType = utoolsApi && typeof utoolsApi.getWindowType === "function" ? utoolsApi.getWindowType() : "main";
let parentIpcCleanup = null;

function ensureMainRuntime() {
  if (ensureMainRuntime.initialized) {
    return;
  }

  stateStore.init(utoolsApi);
  windowManager.init({
    utools: utoolsApi,
    stateStore,
  });
  server.init({
    stateStore,
    windowManager,
  });

  parentIpcCleanup = ipc.registerParentIpc(ipcRenderer, {
    onToolbarClose() {
      services.stopListening().catch((error) => {
        console.error("[vibe-light] toolbar close stop failed", error);
      });
    },
    onToolbarControl(payload) {
      if (!payload || typeof payload !== "object") {
        return;
      }

      if (payload.action === "expand") {
        windowManager.setToolbarExpanded(payload.expanded);
        return;
      }

      if (payload.action === "drag-start") {
        windowManager.startToolbarDrag(payload);
        return;
      }

      if (payload.action === "drag-move") {
        windowManager.moveToolbar(payload);
        return;
      }

      if (payload.action === "drag-end") {
        windowManager.endToolbarDrag(payload);
      }
    },
    onVisualStateRequest() {
      windowManager.syncVisualState();
    },
  });

  stateStore.subscribe(() => {
    windowManager.syncVisualState();
  });

  ensureMainRuntime.initialized = true;
}

function getPanelStateFromSnapshot(snapshot) {
  return {
    listening: snapshot.server.running,
    hookHost: snapshot.config.hook.host,
    hookPort: snapshot.config.hook.port,
    hookPath: snapshot.config.hook.path,
    hookUrl: snapshot.server.url,
    lighting: snapshot.config.lighting,
    providerActive: snapshot.config.provider.active,
    providerThemes: snapshot.config.providers,
    visualStatus: snapshot.visual.status,
    visualLabel: snapshot.visual.label,
    sourceEvent: snapshot.visual.sourceEvent,
    providerId: snapshot.visual.providerId,
    error: snapshot.server.error,
  };
}

function buildConfigPatchFromPanelState(panelState) {
  const patch = {};

  if (panelState && typeof panelState === "object") {
    if (
      typeof panelState.hookHost === "string" ||
      panelState.hookPort !== undefined ||
      typeof panelState.hookPath === "string"
    ) {
      patch.hook = {
        host: panelState.hookHost,
        port: panelState.hookPort,
        path: panelState.hookPath,
      };
    }

    if (panelState.lighting && typeof panelState.lighting === "object") {
      patch.lighting = {
        edgeThickness: panelState.lighting.edgeThickness,
        animationMode: panelState.lighting.animationMode,
      };
    }

    if (typeof panelState.providerActive === "string") {
      patch.provider = {
        active: panelState.providerActive,
      };
    }

    if (panelState.providerThemes && typeof panelState.providerThemes === "object") {
      patch.providers = panelState.providerThemes;
    }
  }

  return patch;
}

function handleConfigSideEffects(previousConfig, nextConfig) {
  const hookChanged =
    previousConfig.hook.host !== nextConfig.hook.host ||
    previousConfig.hook.port !== nextConfig.hook.port ||
    previousConfig.hook.path !== nextConfig.hook.path;
  const thicknessChanged = previousConfig.lighting.edgeThickness !== nextConfig.lighting.edgeThickness;
  const modeChanged = previousConfig.lighting.animationMode !== nextConfig.lighting.animationMode;
  const providerChanged = previousConfig.provider.active !== nextConfig.provider.active;

  // 强制同步视觉状态，确保颜色变化立即生效
  const themesChanged = JSON.stringify(previousConfig.providers) !== JSON.stringify(nextConfig.providers);
  const isRunning = stateStore.getState().server.running;

  if (hookChanged && isRunning) {
    return server.stop().then(() => {
      return server.start();
    });
  }

  if (thicknessChanged) {
    if (stateStore.getState().windows.overlaysVisible) {
      windowManager.resizeOverlays(nextConfig.lighting.edgeThickness);
    }
    windowManager.syncVisualState();  // 同时同步颜色
    return Promise.resolve();
  }

  if (modeChanged || providerChanged || themesChanged) {
    windowManager.syncVisualState();
  }

  return Promise.resolve();
}

const services = {
  async openExternalUrl(url) {
    const value = typeof url === "string" ? url.trim() : "";
    if (!/^https?:\/\//i.test(value)) {
      throw new Error("Only HTTP(S) URLs can be opened externally");
    }

    if (shell && typeof shell.openExternal === "function") {
      await shell.openExternal(value);
      return true;
    }

    if (utoolsApi && typeof utoolsApi.shellOpenExternal === "function") {
      utoolsApi.shellOpenExternal(value);
      return true;
    }

    return false;
  },

  async startListening(panelState) {
    ensureMainRuntime();

    if (panelState && typeof panelState === "object") {
      await services.savePanelDraft(panelState);
    }

    const currentState = stateStore.getState();
    if (!currentState.windows.overlaysVisible) {
      windowManager.show(currentState.config.lighting.edgeThickness);
    }

    try {
      await server.start();
      return stateStore.getState();
    } catch (error) {
      windowManager.hide();
      throw error;
    }
  },

  async stopListening() {
    ensureMainRuntime();
    await server.stop();
    windowManager.hide();
    stateStore.setVisual(
      {
        status: STATUS.idle,
        sourceEvent: "idle",
        label: getStatusMeta(STATUS.idle).label,
        providerId: stateStore.getConfig().provider.active,
      },
      null
    );
    return stateStore.getState();
  },

  getState() {
    ensureMainRuntime();
    return stateStore.getState();
  },

  getPanelState() {
    ensureMainRuntime();
    return getPanelStateFromSnapshot(stateStore.getState());
  },

  getConfig() {
    ensureMainRuntime();
    return stateStore.getConfig();
  },

  async savePanelDraft(panelState) {
    ensureMainRuntime();
    const previousConfig = stateStore.getConfig();
    const nextConfig = stateStore.saveConfig(buildConfigPatchFromPanelState(panelState));
    await handleConfigSideEffects(previousConfig, nextConfig);
    return nextConfig;
  },

  async saveConfig(partialConfig) {
    ensureMainRuntime();
    const previousConfig = stateStore.getConfig();
    const nextConfig = stateStore.saveConfig(partialConfig || {});
    await handleConfigSideEffects(previousConfig, nextConfig);
    return nextConfig;
  },

  async resetPanelDraft() {
    ensureMainRuntime();
    const previousConfig = stateStore.getConfig();
    const nextConfig = stateStore.resetConfig();
    await handleConfigSideEffects(previousConfig, nextConfig);
    return nextConfig;
  },

  subscribe(listener) {
    ensureMainRuntime();
    if (typeof listener !== "function") {
      return function noop() {};
    }
    return stateStore.subscribe((snapshot) => {
      listener(getPanelStateFromSnapshot(snapshot));
    });
  },
};

function expose(name, value) {
  if (contextBridge && typeof contextBridge.exposeInMainWorld === "function") {
    try {
      contextBridge.exposeInMainWorld(name, value);
      return;
    } catch (error) {
      void error;
    }
  }

  if (typeof window !== "undefined") {
    window[name] = value;
  }
}

function setupChildBridge() {
  if (windowType !== "browser") {
    return;
  }

  expose("vibeLightWindow", ipc.createChildBridge(ipcRenderer, utoolsApi));
}

expose("services", services);
setupChildBridge();

if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", () => {
    if (typeof parentIpcCleanup === "function") {
      parentIpcCleanup();
    }
  });
}
