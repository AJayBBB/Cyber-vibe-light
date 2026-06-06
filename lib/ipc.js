"use strict";

const { CHANNELS } = require("./constants");

function registerParentIpc(ipcRenderer, handlers) {
  if (!ipcRenderer || typeof ipcRenderer.on !== "function") {
    return function noop() {};
  }

  const closeHandler = function closeHandler(event, payload) {
    if (handlers && typeof handlers.onToolbarClose === "function") {
      handlers.onToolbarClose(payload || {});
    }
  };

  ipcRenderer.on(CHANNELS.toolbarClose, closeHandler);

  const controlHandler = function controlHandler(event, payload) {
    if (handlers && typeof handlers.onToolbarControl === "function") {
      handlers.onToolbarControl(payload || {});
    }
  };

  ipcRenderer.on(CHANNELS.toolbarControl, controlHandler);

  const visualStateRequestHandler = function visualStateRequestHandler() {
    if (handlers && typeof handlers.onVisualStateRequest === "function") {
      handlers.onVisualStateRequest();
    }
  };

  ipcRenderer.on(CHANNELS.visualStateRequest, visualStateRequestHandler);

  return function cleanup() {
    if (typeof ipcRenderer.removeListener === "function") {
      ipcRenderer.removeListener(CHANNELS.toolbarClose, closeHandler);
      ipcRenderer.removeListener(CHANNELS.toolbarControl, controlHandler);
      ipcRenderer.removeListener(CHANNELS.visualStateRequest, visualStateRequestHandler);
    }
  };
}

function createChildBridge(ipcRenderer, utoolsApi) {
  let currentVisualState = null;
  const listeners = new Set();

  if (ipcRenderer && typeof ipcRenderer.on === "function") {
    ipcRenderer.on(CHANNELS.visualState, function handleVisualState(event, payload) {
      currentVisualState = payload;
      listeners.forEach((listener) => {
        try {
          listener(payload);
        } catch (error) {
          console.error("[vibe-light] child listener failed", error);
        }
      });
    });
  }

  return {
    getCurrentState() {
      return currentVisualState;
    },

    subscribe(listener) {
      if (typeof listener !== "function") {
        return function noop() {};
      }

      listeners.add(listener);
      if (currentVisualState) {
        listener(currentVisualState);
      } else if (utoolsApi && typeof utoolsApi.sendToParent === "function") {
        utoolsApi.sendToParent(CHANNELS.visualStateRequest, {});
      }
      return function unsubscribe() {
        listeners.delete(listener);
      };
    },

    requestClose(payload) {
      if (utoolsApi && typeof utoolsApi.sendToParent === "function") {
        utoolsApi.sendToParent(CHANNELS.toolbarClose, payload || {});
      }
    },

    requestToolbarControl(payload) {
      if (utoolsApi && typeof utoolsApi.sendToParent === "function") {
        utoolsApi.sendToParent(CHANNELS.toolbarControl, payload || {});
      }
    },
  };
}

module.exports = {
  createChildBridge,
  registerParentIpc,
};
