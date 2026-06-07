"use strict";

const {
  CHANNELS,
  TOOLBAR_COLLAPSED_SIZE,
  TOOLBAR_HEIGHT,
  TOOLBAR_TOP_MARGIN,
  WINDOW_NAMES,
  WINDOW_SIDES,
} = require("./constants");
const { buildOverlayBounds, buildToolbarBounds, clamp, getDisplayMetrics, getVisualMeta } = require("./utils");

function createWindowManager() {
  let utoolsApi = null;
  let stateStore = null;
  const overlayWindows = new Map();
  let toolbarWindow = null;
  let toolbarExpanded = false;
  let toolbarAnchor = null;
  let toolbarDragAnchorOffset = null;
  let displayBoundsCache = null;
  let overlayBoundsCache = null;

  function decorateWindow(win, interactive) {
    if (!win) {
      return;
    }

    try {
      win.setAlwaysOnTop(true, "screen-saver");
    } catch (error) {
      try {
        win.setAlwaysOnTop(true);
      } catch (innerError) {
        console.error("[vibe-light] setAlwaysOnTop failed", innerError);
      }
    }

    try {
      win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    } catch (error) {
      void error;
    }

    if (!interactive) {
      try {
        win.setIgnoreMouseEvents(true, { forward: true });
      } catch (error) {
        void error;
      }
    }
  }

  function buildWindowOptions(bounds, interactive, title) {
    return {
      title,
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height,
      frame: false,
      show: true,
      transparent: true,
      resizable: false,
      movable: interactive,
      minimizable: false,
      maximizable: false,
      closable: true,
      focusable: interactive,
      fullscreenable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      thickFrame: false,
      roundedCorners: false,
      hasShadow: false,
      backgroundColor: "#00000000",
      webPreferences: {
        preload: "preload.js",
      },
    };
  }

  function readWindowBounds(win, fallback) {
    if (!win || typeof win.getBounds !== "function") {
      return fallback;
    }

    try {
      return win.getBounds();
    } catch (error) {
      return fallback;
    }
  }

  function updateToolbarAnchor(bounds) {
    if (!bounds) {
      return;
    }

    toolbarAnchor = {
      x: bounds.x + Math.round(bounds.width / 2),
      y: bounds.y + Math.round(bounds.height / 2),
    };
  }

  function getDisplayArea() {
    if (!displayBoundsCache) {
      displayBoundsCache = getDisplayMetrics(utoolsApi);
    }
    return displayBoundsCache;
  }

  function getToolbarBounds() {
    return buildToolbarBounds(getDisplayArea(), toolbarAnchor, toolbarExpanded);
  }

  function setWindowBounds(win, bounds) {
    if (!win || !bounds || typeof win.setBounds !== "function") {
      return;
    }

    try {
      win.setBounds(bounds);
    } catch (error) {
      console.error("[vibe-light] set bounds failed", error);
    }
  }

  function applyToolbarBounds(bounds) {
    if (!toolbarWindow || !bounds) {
      return;
    }

    setWindowBounds(toolbarWindow, bounds);
    updateToolbarAnchor(bounds);
  }

  function createOverlayWindow(side, bounds) {
    let overlayWindow = null;
    overlayWindow = utoolsApi.createBrowserWindow(
      "overlay.html?side=" + encodeURIComponent(side),
      buildWindowOptions(bounds, false, WINDOW_NAMES.overlay + ":" + side),
      function onReady() {
        decorateWindow(overlayWindow, false);
      }
    );

    decorateWindow(overlayWindow, false);
    return overlayWindow;
  }

  function createToolbar(bounds) {
    let windowRef = null;
    windowRef = utoolsApi.createBrowserWindow(
      "toolbar.html",
      buildWindowOptions(bounds, true, WINDOW_NAMES.toolbar),
      function onReady() {
        decorateWindow(windowRef, true);
      }
    );

    decorateWindow(windowRef, true);
    return windowRef;
  }

  function closeWindow(win) {
    if (!win) {
      return;
    }
    try {
      if (!win.isDestroyed || !win.isDestroyed()) {
        win.close();
      }
    } catch (error) {
      try {
        win.destroy();
      } catch (innerError) {
        console.error("[vibe-light] close window failed", innerError);
      }
    }
  }

  function buildVisualState() {
    const snapshot = stateStore.getState();
    const meta = getVisualMeta(snapshot.config, snapshot.visual);
    return {
      status: snapshot.visual.status,
      label: snapshot.visual.label,
      sourceEvent: snapshot.visual.sourceEvent,
      providerId: snapshot.visual.providerId,
      updatedAt: snapshot.visual.updatedAt,
      meta,
      edgeThickness: snapshot.config.lighting.edgeThickness,
      toolbarHeight: TOOLBAR_HEIGHT,
      animationMode: snapshot.config.lighting.animationMode,
      theme: snapshot.config.providers[snapshot.visual.providerId || snapshot.config.provider.active],
    };
  }

  function broadcast() {
    const visualState = buildVisualState();

    overlayWindows.forEach((win) => {
      try {
        win.webContents.send(CHANNELS.visualState, visualState);
      } catch (error) {
        console.error("[vibe-light] overlay broadcast failed", error);
      }
    });

    if (toolbarWindow) {
      try {
        toolbarWindow.webContents.send(CHANNELS.visualState, visualState);
      } catch (error) {
        console.error("[vibe-light] toolbar broadcast failed", error);
      }
    }
  }

  function recreateWindows() {
    const wasVisible = overlayWindows.size || toolbarWindow;
    if (!wasVisible) {
      return;
    }
    const snapshot = stateStore.getState();
    hide();
    show(snapshot.config.lighting.edgeThickness);
  }

  return {
    init(options) {
      utoolsApi = options.utools;
      stateStore = options.stateStore;
    },

    resizeOverlays(edgeThickness) {
      if (!overlayWindows.size) {
        return;
      }

      const displayMetrics = getDisplayMetrics(utoolsApi);
      displayBoundsCache = displayMetrics;
      const overlayBounds = buildOverlayBounds(displayMetrics, edgeThickness);
      overlayBoundsCache = overlayBounds;

      WINDOW_SIDES.forEach((side) => {
        const overlayWindow = overlayWindows.get(side);
        if (overlayWindow) {
          setWindowBounds(overlayWindow, overlayBounds[side]);
        }
      });

      if (toolbarWindow) {
        const currentBounds = readWindowBounds(toolbarWindow, getToolbarBounds());
        updateToolbarAnchor(currentBounds);
        // 固定使用展开尺寸（Windows 闪烁修复）
        const fixedBounds = buildToolbarBounds(displayMetrics, toolbarAnchor, true);
        applyToolbarBounds(fixedBounds);
      }

      broadcast();
    },

    show(edgeThickness) {
      if (!utoolsApi || typeof utoolsApi.createBrowserWindow !== "function") {
        throw new Error("uTools createBrowserWindow is unavailable");
      }

      const snapshot = stateStore.getState();
      const thickness = edgeThickness || snapshot.config.lighting.edgeThickness;
      const displayMetrics = getDisplayMetrics(utoolsApi);
      const displayBounds = displayMetrics.bounds;
      const workArea = displayMetrics.workArea;
      displayBoundsCache = displayMetrics;
      const overlayBounds = buildOverlayBounds(displayMetrics, thickness);
      overlayBoundsCache = overlayBounds;

      if (!overlayWindows.size) {
        WINDOW_SIDES.forEach((side) => {
          overlayWindows.set(side, createOverlayWindow(side, overlayBounds[side]));
        });

        // uTools/Electron on macOS may apply a slightly different initial placement
        // than subsequent bounds updates, so we immediately normalize once.
        WINDOW_SIDES.forEach((side) => {
          const overlayWindow = overlayWindows.get(side);
          if (overlayWindow) {
            setWindowBounds(overlayWindow, overlayBounds[side]);
          }
        });
      }

      if (!toolbarWindow) {
        toolbarExpanded = false;
        if (!toolbarAnchor) {
          toolbarAnchor = {
            x: workArea.x + Math.round(workArea.width / 2),
            y: workArea.y + TOOLBAR_TOP_MARGIN + Math.round(TOOLBAR_HEIGHT / 2),
          };
        }
        // 固定使用展开尺寸，CSS 控制视觉收缩（Windows 闪烁修复）
        const fixedBounds = buildToolbarBounds(displayMetrics, toolbarAnchor, true);
        toolbarWindow = createToolbar(fixedBounds);
      }

      stateStore.patchWindows({
        overlaysVisible: true,
        toolbarVisible: true,
      });

      broadcast();
      setTimeout(() => {
        this.resizeOverlays(thickness);
      }, 32);
      setTimeout(broadcast, 180);
      return {
        displayBounds,
        overlayBounds,
      };
    },

    hide() {
      overlayWindows.forEach((win) => closeWindow(win));
      overlayWindows.clear();
      closeWindow(toolbarWindow);
      toolbarWindow = null;
      toolbarExpanded = false;
      toolbarDragAnchorOffset = null;
      displayBoundsCache = null;
      overlayBoundsCache = null;

      stateStore.patchWindows({
        overlaysVisible: false,
        toolbarVisible: false,
      });
    },

    recreate() {
      recreateWindows();
    },

    setToolbarExpanded(expanded) {
      if (!toolbarWindow) {
        return;
      }

      const nextExpanded = Boolean(expanded);
      if (toolbarExpanded === nextExpanded) {
        return;
      }

      toolbarExpanded = nextExpanded;

      // 窗口 bounds 固定不变，只通过 IPC 通知渲染进程更新 CSS（Windows 闪烁修复）
      broadcast();
    },

    startToolbarDrag(payload) {
      if (!toolbarWindow || !payload) {
        return;
      }

      const currentBounds = readWindowBounds(toolbarWindow, getToolbarBounds());
      const pointerX = Number(payload.screenX);
      const pointerY = Number(payload.screenY);
      if (!Number.isFinite(pointerX) || !Number.isFinite(pointerY)) {
        return;
      }

      toolbarExpanded = true;
      updateToolbarAnchor(currentBounds);
      applyToolbarBounds(getToolbarBounds());
      toolbarDragAnchorOffset = {
        x: Math.round(pointerX) - toolbarAnchor.x,
        y: Math.round(pointerY) - toolbarAnchor.y,
      };
      broadcast();
    },

    moveToolbar(payload) {
      if (!toolbarWindow || !toolbarDragAnchorOffset || !payload) {
        return;
      }

      const pointerX = Number(payload.screenX);
      const pointerY = Number(payload.screenY);
      if (!Number.isFinite(pointerX) || !Number.isFinite(pointerY)) {
        return;
      }

      const displayBounds = getDisplayArea();
      const nextAnchor = {
        x: Math.round(pointerX) - toolbarDragAnchorOffset.x,
        y: Math.round(pointerY) - toolbarDragAnchorOffset.y,
      };
      // 固定使用展开尺寸（Windows 闪烁修复）
      const nextBounds = buildToolbarBounds(displayBounds, nextAnchor, true);
      const clampedBounds = {
        x: clamp(
          nextBounds.x,
          displayBounds.bounds.x,
          displayBounds.bounds.x + displayBounds.bounds.width - nextBounds.width
        ),
        y: clamp(
          nextBounds.y,
          displayBounds.workArea.y,
          displayBounds.bounds.y + displayBounds.bounds.height - nextBounds.height
        ),
        width: nextBounds.width,
        height: nextBounds.height,
      };

      applyToolbarBounds(clampedBounds);
    },

    endToolbarDrag(payload) {
      if (toolbarWindow && toolbarDragAnchorOffset && payload) {
        this.moveToolbar(payload);
      }
      toolbarDragAnchorOffset = null;
    },

    syncVisualState() {
      if (!overlayWindows.size && !toolbarWindow) {
        return;
      }
      broadcast();
    },
  };
}

module.exports = createWindowManager();
