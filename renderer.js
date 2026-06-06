(function () {
  var PROVIDER_LABELS = {
    codex: "Codex",
    claude_code: "Claude Code",
    opencode: "OpenCode",
    gemini: "Gemini",
    openclaw: "Openclaw",
    hermes: "Hermes"
  };
  var ACTIVE_PROVIDERS = Object.keys(PROVIDER_LABELS);
  var LEGACY_PROVIDER_THEMES = {
    claude_code: {
      idle: "#5D8BFF",
      thinking: "#FF72B5",
      input: "#76E39B",
      error: "#FF5A68"
    }
  };
  var defaults = {
    listening: false,
    hookHost: "127.0.0.1",
    hookPort: 3030,
    hookPath: "/hook",
    hookUrl: "http://127.0.0.1:3030/hook",
    lighting: {
      edgeThickness: 10,
      animationMode: "breathe"
    },
    providerActive: "codex",
    providerThemes: {
      codex: {
        idle: "#4C8DFF",
        thinking: "#FF61C8",
        input: "#3DDC84",
        error: "#FF4D5F"
      },
      claude_code: {
        idle: "#C58B3F",
        thinking: "#8E7CFF",
        input: "#5FD0A5",
        error: "#FF5A68"
      },
      opencode: {
        idle: "#2DD4FF",
        thinking: "#FF9A3C",
        input: "#98F871",
        error: "#FF5C7A"
      },
      gemini: {
        idle: "#4285F4",
        thinking: "#FBBC04",
        input: "#34A853",
        error: "#EA4335"
      },
      openclaw: {
        idle: "#00B8A9",
        thinking: "#7C4DFF",
        input: "#F9C74F",
        error: "#F94144"
      },
      hermes: {
        idle: "#D4AF37",
        thinking: "#7A5CFF",
        input: "#2EC4B6",
        error: "#E71D36"
      }
    },
    visualStatus: "idle",
    visualLabel: "空闲",
    sourceEvent: "idle",
    providerId: "codex",
    error: ""
  };

  var state = cloneDefaults();
  var services = resolveServices();
  var unsubscribe = null;
  var toastTimer = null;
  var thicknessPersistTimer = null;

  var elements = {
    statusText: document.getElementById("statusText"),
    statusHint: document.getElementById("statusHint"),
    lastAction: document.getElementById("lastAction"),
    saveState: document.getElementById("saveState"),
    serviceMode: document.getElementById("serviceMode"),
    activeProviderText: document.getElementById("activeProviderText"),
    animationModeText: document.getElementById("animationModeText"),
    runtimeMessage: document.getElementById("runtimeMessage"),
    edgeThickness: document.getElementById("edgeThickness"),
    edgeThicknessValue: document.getElementById("edgeThicknessValue"),
    hookHost: document.getElementById("hookHost"),
    hookPort: document.getElementById("hookPort"),
    hookPath: document.getElementById("hookPath"),
    hookUrl: document.getElementById("hookUrl"),
    externalLinks: Array.prototype.slice.call(document.querySelectorAll(".external-link")),
    startButton: document.getElementById("startButton"),
    stopButton: document.getElementById("stopButton"),
    resetDraftButton: document.getElementById("resetDraftButton"),
    previewStage: document.getElementById("previewStage"),
    providerTabs: Array.prototype.slice.call(document.querySelectorAll(".provider-tab")),
    animationModes: Array.prototype.slice.call(document.querySelectorAll("input[name='animationMode']")),
    providerIdleColor: document.getElementById("providerIdleColor"),
    providerIdleText: document.getElementById("providerIdleText"),
    providerThinkingColor: document.getElementById("providerThinkingColor"),
    providerThinkingText: document.getElementById("providerThinkingText"),
    providerInputColor: document.getElementById("providerInputColor"),
    providerInputText: document.getElementById("providerInputText"),
    providerErrorColor: document.getElementById("providerErrorColor"),
    providerErrorText: document.getElementById("providerErrorText"),
    toast: document.getElementById("toast")
  };

  bindEvents();
  hydrateFromService()
    .catch(function () {
      return null;
    })
    .finally(function () {
      renderAll("初始化面板");
    });

  function resolveServices() {
    if (!window.services || typeof window.services !== "object") {
      return null;
    }

    return {
      getPanelState: normalizeMethod(window.services.getPanelState || window.services.getState),
      startListening: normalizeMethod(window.services.startListening || window.services.start),
      stopListening: normalizeMethod(window.services.stopListening || window.services.stop),
      savePanelDraft: normalizeMethod(window.services.savePanelDraft || window.services.saveDraft),
      resetPanelDraft: normalizeMethod(window.services.resetPanelDraft || window.services.resetDraft),
      openExternalUrl: normalizeMethod(window.services.openExternalUrl || window.services.openExternal),
      subscribe: normalizeMethod(window.services.subscribe)
    };
  }

  function normalizeMethod(method) {
    return typeof method === "function" ? method.bind(window.services) : null;
  }

  function cloneDefaults() {
    return JSON.parse(JSON.stringify(defaults));
  }

  function hydrateFromService() {
    if (!services || !services.getPanelState) {
      return Promise.resolve();
    }

    return Promise.resolve(services.getPanelState()).then(function (remoteState) {
      if (remoteState && typeof remoteState === "object") {
        state = mergePanelState(remoteState);
      }
    });
  }

  function bindEvents() {
    elements.edgeThickness.addEventListener("input", function () {
      state.lighting.edgeThickness = sanitizeThickness(elements.edgeThickness.value, state.lighting.edgeThickness);
      renderAll();
      window.clearTimeout(thicknessPersistTimer);
      thicknessPersistTimer = window.setTimeout(function () {
        persistDraft("已调整灯带大小");
      }, 180);
    });

    elements.edgeThickness.addEventListener("change", function () {
      state.lighting.edgeThickness = sanitizeThickness(elements.edgeThickness.value, state.lighting.edgeThickness);
      window.clearTimeout(thicknessPersistTimer);
      persistDraft("已调整灯带大小");
      renderAll();
    });

    elements.hookHost.addEventListener("change", function () {
      state.hookHost = normalizeText(elements.hookHost.value, defaults.hookHost);
      syncHookUrl();
      persistDraft("已保存 Hook IP");
      renderAll();
    });

    elements.hookPort.addEventListener("change", function () {
      state.hookPort = sanitizePort(elements.hookPort.value, defaults.hookPort);
      syncHookUrl();
      persistDraft("已保存 Hook 端口");
      renderAll();
    });

    elements.hookPath.addEventListener("change", function () {
      state.hookPath = sanitizePath(elements.hookPath.value, defaults.hookPath);
      syncHookUrl();
      persistDraft("已保存 Hook 路径");
      renderAll();
    });

    elements.animationModes.forEach(function (input) {
      input.addEventListener("change", function () {
        if (input.checked) {
          state.lighting.animationMode = input.value;
          persistDraft("已切换灯效模式");
          renderAll();
        }
      });
    });

    elements.providerTabs.forEach(function (button) {
      button.addEventListener("click", function () {
        state.providerActive = button.dataset.provider;
        syncProviderEditor();
        persistDraft("已切换 Provider 配置");
        renderAll();
      });
    });

    bindProviderColorPair("idle");
    bindProviderColorPair("thinking");
    bindProviderColorPair("input");
    bindProviderColorPair("error");

    elements.startButton.addEventListener("click", function () {
      void toggleListening(true);
    });

    elements.stopButton.addEventListener("click", function () {
      void toggleListening(false);
    });

    elements.resetDraftButton.addEventListener("click", function () {
      state = cloneDefaults();
      persistDraft("已恢复默认配置");
      if (services && services.resetPanelDraft) {
        void services.resetPanelDraft();
      }
      renderAll("恢复默认配置");
    });

    elements.externalLinks.forEach(function (link) {
      link.addEventListener("click", function (event) {
        if (!services || !services.openExternalUrl) {
          return;
        }

        event.preventDefault();
        Promise.resolve(services.openExternalUrl(link.href))
          .then(function (opened) {
            if (!opened) {
              window.location.href = link.href;
            }
          })
          .catch(function () {
            window.location.href = link.href;
          });
      });
    });

    if (services && services.subscribe) {
      unsubscribe = services.subscribe(function (snapshot) {
        state = mergePanelState(snapshot);
        renderAll(state.listening ? "收到运行时状态更新" : "收到停止状态更新");
      });
    }

    window.addEventListener("beforeunload", function () {
      window.clearTimeout(thicknessPersistTimer);
      if (typeof unsubscribe === "function") {
        unsubscribe();
      }
    });
  }

  function bindProviderColorPair(key) {
    var map = {
      idle: ["providerIdleColor", "providerIdleText"],
      thinking: ["providerThinkingColor", "providerThinkingText"],
      input: ["providerInputColor", "providerInputText"],
      error: ["providerErrorColor", "providerErrorText"]
    };

    var pair = map[key];
    var colorInput = elements[pair[0]];
    var textInput = elements[pair[1]];

    colorInput.addEventListener("input", function () {
      updateProviderColor(key, colorInput.value);
      textInput.value = state.providerThemes[state.providerActive][key];
      renderAll();
    });

    colorInput.addEventListener("change", function () {
      persistDraft("已更新状态颜色");
    });

    textInput.addEventListener("change", function () {
      updateProviderColor(key, textInput.value);
      colorInput.value = state.providerThemes[state.providerActive][key];
      textInput.value = state.providerThemes[state.providerActive][key];
      persistDraft("已更新状态颜色");
      renderAll();
    });
  }

  function updateProviderColor(key, value) {
    state.providerThemes[state.providerActive][key] = toHex(
      value,
      state.providerThemes[state.providerActive][key]
    );
  }

  function toggleListening(nextListening) {
    if (!services) {
      state.listening = nextListening;
      renderAll(nextListening ? "本地演示已启动" : "本地演示已停止");
      return Promise.resolve();
    }

    var payload = exportPanelState();
    var request = nextListening
      ? services.startListening && services.startListening(payload)
      : services.stopListening && services.stopListening();

    return Promise.resolve(request)
      .then(function () {
        state.listening = nextListening;
        showToast(nextListening ? "监听服务已启动" : "监听服务已停止");
      })
      .catch(function () {
        state.listening = false;
        elements.runtimeMessage.textContent = "真实服务调用失败，请检查 preload 注入与主进程实现。";
        showToast("真实服务调用失败");
      })
      .finally(function () {
        renderAll(nextListening ? "监听已启动" : "监听已停止");
      });
  }

  function persistDraft(actionText) {
    if (services && services.savePanelDraft) {
      void services.savePanelDraft(exportPanelState());
    }
    if (elements.saveState) {
      elements.saveState.textContent = "已保存";
    }
    if (elements.lastAction && actionText) {
      elements.lastAction.textContent = actionText;
    }
  }

  function exportPanelState() {
    return {
      hookHost: state.hookHost,
      hookPort: state.hookPort,
      hookPath: state.hookPath,
      hookUrl: state.hookUrl,
      lighting: {
        edgeThickness: state.lighting.edgeThickness,
        animationMode: state.lighting.animationMode
      },
      providerActive: state.providerActive,
      providerThemes: state.providerThemes
    };
  }

  function renderAll(actionText) {
    syncHookUrl();
    syncInputs();
    syncProviderTabs();
    syncProviderEditor();
    renderPreview();
    renderStatus();
    renderServiceMode();

    if (actionText) {
      elements.lastAction.textContent = actionText;
    }
  }

  function syncInputs() {
    elements.edgeThickness.value = String(state.lighting.edgeThickness);
    elements.edgeThicknessValue.textContent = state.lighting.edgeThickness + "px";
    elements.hookHost.value = state.hookHost;
    elements.hookPort.value = String(state.hookPort);
    elements.hookPath.value = state.hookPath;
    elements.hookUrl.textContent = state.hookUrl;
    elements.activeProviderText.textContent = getProviderLabel(state.providerActive);
    elements.animationModeText.textContent = getModeLabel(state.lighting.animationMode);

    elements.animationModes.forEach(function (input) {
      input.checked = input.value === state.lighting.animationMode;
      if (input.parentElement) {
        input.parentElement.classList.toggle("is-active", input.checked);
      }
    });

    elements.startButton.disabled = Boolean(state.listening);
    elements.stopButton.disabled = !state.listening;
  }

  function syncProviderTabs() {
    elements.providerTabs.forEach(function (button) {
      button.classList.toggle("is-active", button.dataset.provider === state.providerActive);
    });
  }

  function syncProviderEditor() {
    var theme = state.providerThemes[state.providerActive];
    syncColorField(elements.providerIdleColor, elements.providerIdleText, theme.idle);
    syncColorField(elements.providerThinkingColor, elements.providerThinkingText, theme.thinking);
    syncColorField(elements.providerInputColor, elements.providerInputText, theme.input);
    syncColorField(elements.providerErrorColor, elements.providerErrorText, theme.error);
  }

  function syncColorField(colorInput, textInput, value) {
    colorInput.value = value;
    textInput.value = value;
  }

  function renderPreview() {
    var theme = state.providerThemes[state.providerActive];
    var accentColor = getThemeColorForStatus(theme, state.visualStatus || "idle");
    document.documentElement.style.setProperty("--preview-idle", theme.idle);
    document.documentElement.style.setProperty("--preview-thinking", theme.thinking);
    document.documentElement.style.setProperty("--preview-input", theme.input);
    document.documentElement.style.setProperty("--preview-error", theme.error);
    document.documentElement.style.setProperty("--mode-accent-color", accentColor);
    document.documentElement.style.setProperty("--preview-thickness", state.lighting.edgeThickness + "px");
    elements.previewStage.dataset.mode = state.lighting.animationMode;
    elements.previewStage.dataset.status = state.visualStatus || "idle";
  }

  function getThemeColorForStatus(theme, status) {
    if (status === "thinking") {
      return theme.thinking;
    }
    if (status === "approval") {
      return theme.input;
    }
    if (status === "error") {
      return theme.error;
    }
    return theme.idle;
  }

  function renderStatus() {
    var visualStatus = state.visualStatus || (state.listening ? "thinking" : "idle");
    var statusClassName = "status-pill status-pill--" + visualStatus;
    elements.statusText.className = statusClassName;

    if (state.listening) {
      elements.statusText.textContent = "监听中 · " + getStatusLabel(visualStatus);
      elements.statusHint.textContent = "Provider " + getProviderLabel(state.providerId || state.providerActive) + " 的 Hook 正在接收事件。";
      elements.runtimeMessage.textContent = buildRuntimeMessage(visualStatus, state.sourceEvent);
    } else {
      elements.statusText.textContent = "未启动监听";
      elements.statusHint.textContent = "监听服务尚未启动，当前界面使用本地演示状态。";
      elements.runtimeMessage.textContent = services
        ? "已连接适配层，等待启动监听。"
        : "等待连接真实服务，当前使用演示状态切换。";
    }
  }

  function renderServiceMode() {
    if (services) {
      elements.serviceMode.textContent = "已检测到服务注入";
      elements.serviceMode.classList.add("service-badge--connected");
    } else {
      elements.serviceMode.textContent = "本地草稿模式";
      elements.serviceMode.classList.remove("service-badge--connected");
    }
  }

  function mergePanelState(input) {
    var next = cloneDefaults();
    var normalizedInput = normalizePanelInput(input);

    if (!normalizedInput) {
      return next;
    }

    next.listening = Boolean(normalizedInput.listening);
    next.hookHost = normalizeText(normalizedInput.hookHost, defaults.hookHost);
    next.hookPort = sanitizePort(normalizedInput.hookPort, defaults.hookPort);
    next.hookPath = sanitizePath(normalizedInput.hookPath, defaults.hookPath);
    next.hookUrl = normalizeText(
      normalizedInput.hookUrl,
      buildHookUrl(next.hookHost, next.hookPort, next.hookPath)
    );
    next.lighting.edgeThickness = sanitizeThickness(
      normalizedInput.lighting && normalizedInput.lighting.edgeThickness,
      defaults.lighting.edgeThickness
    );
    next.lighting.animationMode = normalizeMode(
      normalizedInput.lighting && normalizedInput.lighting.animationMode,
      defaults.lighting.animationMode
    );
    next.providerActive = normalizeProviderId(normalizedInput.providerActive, defaults.providerActive);
    next.providerThemes = mergeProviderThemes(normalizedInput.providerThemes);
    next.visualStatus = normalizeVisualStatus(normalizedInput.visualStatus, "idle");
    next.visualLabel = normalizeText(normalizedInput.visualLabel, getStatusLabel(next.visualStatus));
    next.sourceEvent = normalizeText(normalizedInput.sourceEvent, "idle");
    next.providerId = normalizeProviderId(normalizedInput.providerId, next.providerActive);
    next.error = normalizeText(normalizedInput.error, "");
    return next;
  }

  function normalizePanelInput(input) {
    if (!input || typeof input !== "object") {
      return null;
    }

    if (input.config && input.server && input.visual) {
      return {
        listening: input.server.running,
        hookHost: input.config.hook && input.config.hook.host,
        hookPort: input.config.hook && input.config.hook.port,
        hookPath: input.config.hook && input.config.hook.path,
        hookUrl: input.server.url,
        lighting: input.config.lighting,
        providerActive: input.config.provider && input.config.provider.active,
        providerThemes: input.config.providers,
        visualStatus: input.visual.status,
        visualLabel: input.visual.label,
        sourceEvent: input.visual.sourceEvent,
        providerId: input.visual.providerId,
        error: input.server.error
      };
    }

    return input;
  }

  function mergeProviderThemes(input) {
    var merged = JSON.parse(JSON.stringify(defaults.providerThemes));
    ACTIVE_PROVIDERS.forEach(function (providerId) {
      if (input && input[providerId]) {
        merged[providerId].idle = toHex(input[providerId].idle, merged[providerId].idle);
        merged[providerId].thinking = toHex(input[providerId].thinking, merged[providerId].thinking);
        merged[providerId].input = toHex(input[providerId].input, merged[providerId].input);
        merged[providerId].error = toHex(input[providerId].error, merged[providerId].error);
        if (isLegacyProviderTheme(providerId, merged[providerId])) {
          merged[providerId] = JSON.parse(JSON.stringify(defaults.providerThemes[providerId]));
        }
      }
    });
    return merged;
  }

  function isLegacyProviderTheme(providerId, theme) {
    var legacyTheme = LEGACY_PROVIDER_THEMES[providerId];
    return Boolean(
      legacyTheme &&
      theme.idle.toUpperCase() === legacyTheme.idle &&
      theme.thinking.toUpperCase() === legacyTheme.thinking &&
      theme.input.toUpperCase() === legacyTheme.input &&
      theme.error.toUpperCase() === legacyTheme.error
    );
  }

  function syncHookUrl() {
    state.hookUrl = buildHookUrl(state.hookHost, state.hookPort, state.hookPath);
  }

  function buildHookUrl(host, port, path) {
    return "http://" + host + ":" + port + path;
  }

  function getProviderLabel(providerId) {
    return PROVIDER_LABELS[providerId] || PROVIDER_LABELS.codex;
  }

  function getModeLabel(mode) {
    if (mode === "solid") {
      return "纯色常亮";
    }
    if (mode === "snake") {
      return "环绕高光";
    }
    return "氛围呼吸灯";
  }

  function getStatusLabel(status) {
    if (status === "thinking") {
      return "思考中";
    }
    if (status === "approval") {
      return "等待输入";
    }
    if (status === "error") {
      return "报错";
    }
    return "空闲";
  }

  function buildRuntimeMessage(status, sourceEvent) {
    if (status === "approval") {
      return "已收到输入态事件，等待用户确认。事件: " + (sourceEvent || "input");
    }
    if (status === "error") {
      return "Hook 事件触发报错闪烁，请检查上游输入或日志。事件: " + (sourceEvent || "error");
    }
    if (status === "thinking") {
      return "已收到思考中事件，灯带已切到思考色。事件: " + (sourceEvent || "thinking");
    }
    return "运行中但当前为空闲态，灯带显示空闲色。事件: " + (sourceEvent || "idle");
  }

  function showToast(message) {
    if (!elements.toast) {
      return;
    }

    elements.toast.textContent = message;
    elements.toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      elements.toast.classList.remove("is-visible");
    }, 2200);
  }

  function normalizeText(value, fallback) {
    var text = String(value == null ? "" : value).trim();
    return text || fallback;
  }

  function toHex(value, fallback) {
    var normalized = String(value || "").trim().toUpperCase();
    if (/^#[0-9A-F]{6}$/.test(normalized)) {
      return normalized;
    }
    return fallback;
  }

  function sanitizeThickness(value, fallback) {
    var numeric = parseInt(value, 10);
    if (!Number.isInteger(numeric)) {
      return fallback;
    }
    return Math.min(30, Math.max(5, numeric));
  }

  function sanitizePort(value, fallback) {
    var numeric = parseInt(value, 10);
    if (!Number.isInteger(numeric) || numeric < 1 || numeric > 65535) {
      return fallback;
    }
    return numeric;
  }

  function sanitizePath(value, fallback) {
    var text = normalizeText(value, fallback);
    return text.charAt(0) === "/" ? text : "/" + text;
  }

  function normalizeMode(value, fallback) {
    return ["breathe", "solid", "snake"].indexOf(value) >= 0 ? value : fallback;
  }

  function normalizeProviderId(value, fallback) {
    return ACTIVE_PROVIDERS.indexOf(value) >= 0 ? value : fallback;
  }

  function normalizeVisualStatus(value, fallback) {
    return ["idle", "thinking", "approval", "error"].indexOf(value) >= 0 ? value : fallback;
  }
})();
