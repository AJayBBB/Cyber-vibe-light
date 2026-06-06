"use strict";

(function bootstrapOverlay() {
  const edge = document.getElementById("edge");
  const params = new URLSearchParams(window.location.search);
  const side = params.get("side") || "top";

  document.body.dataset.side = side;

  function hexToRgb(hex) {
    var normalized = String(hex || "").trim().replace("#", "");
    if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
      return { r: 76, g: 141, b: 255 };
    }
    return {
      r: parseInt(normalized.slice(0, 2), 16),
      g: parseInt(normalized.slice(2, 4), 16),
      b: parseInt(normalized.slice(4, 6), 16)
    };
  }

  function rgba(rgb, alpha) {
    return "rgba(" + rgb.r + ", " + rgb.g + ", " + rgb.b + ", " + alpha + ")";
  }

  function blendWithWhite(rgb, amount) {
    return {
      r: Math.round(rgb.r + (255 - rgb.r) * amount),
      g: Math.round(rgb.g + (255 - rgb.g) * amount),
      b: Math.round(rgb.b + (255 - rgb.b) * amount)
    };
  }

  function blendWithBlack(rgb, amount) {
    return {
      r: Math.round(rgb.r * (1 - amount)),
      g: Math.round(rgb.g * (1 - amount)),
      b: Math.round(rgb.b * (1 - amount))
    };
  }

  function applyVisualState(visualState) {
    if (!visualState || !visualState.meta || !edge) {
      return;
    }

    var baseRgb = hexToRgb(visualState.meta.color);
    var outerRgb = blendWithBlack(baseRgb, 0.1);
    var bodyRgb = blendWithWhite(baseRgb, 0.08);
    var innerRgb = blendWithWhite(baseRgb, 0.34);
    var coreRgb = blendWithWhite(baseRgb, 0.18);

    document.body.dataset.status = visualState.status;
    document.body.dataset.mode = visualState.animationMode || "breathe";
    document.documentElement.style.setProperty("--light-color", visualState.meta.color);
    document.documentElement.style.setProperty("--light-glow", visualState.meta.glow);
    document.documentElement.style.setProperty("--edge-thickness", (visualState.edgeThickness || 15) + "px");
    document.documentElement.style.setProperty("--light-soft", rgba(baseRgb, 0.24));
    document.documentElement.style.setProperty("--light-mid", rgba(baseRgb, 0.52));
    document.documentElement.style.setProperty("--light-outer", rgba(outerRgb, 0.96));
    document.documentElement.style.setProperty("--light-body", rgba(bodyRgb, 0.72));
    document.documentElement.style.setProperty("--light-inner", rgba(innerRgb, 0.18));
    document.documentElement.style.setProperty("--light-core", rgba(coreRgb, 0.96));
    document.documentElement.style.setProperty("--light-bloom", rgba(baseRgb, 0.34));
    document.documentElement.style.setProperty("--light-haze", rgba(baseRgb, 0.14));
    edge.setAttribute("aria-label", visualState.label);
  }

  if (window.vibeLightWindow && typeof window.vibeLightWindow.subscribe === "function") {
    window.vibeLightWindow.subscribe(applyVisualState);
    applyVisualState(window.vibeLightWindow.getCurrentState());
  }
})();
