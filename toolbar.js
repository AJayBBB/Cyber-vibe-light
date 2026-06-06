"use strict";

(function bootstrapToolbar() {
  const widget = document.getElementById("widget");
  const dragHandle = document.getElementById("dragHandle");
  const button = document.getElementById("closeButton");
  const statusText = document.getElementById("statusText");
  let expanded = false;
  let dragging = false;
  let hovering = false;
  let dragGesture = null;
  let pendingDragMove = null;
  let dragMoveFrame = null;
  const DRAG_START_THRESHOLD = 3;

  function requestToolbarControl(action, extra) {
    if (window.vibeLightWindow && typeof window.vibeLightWindow.requestToolbarControl === "function") {
      window.vibeLightWindow.requestToolbarControl(
        Object.assign(
          {
            action,
          },
          extra || {}
        )
      );
    }
  }

  function setExpanded(nextExpanded) {
    const resolved = Boolean(nextExpanded);
    if (expanded === resolved) {
      return;
    }

    expanded = resolved;
    document.body.dataset.expanded = resolved ? "true" : "false";
    requestToolbarControl("expand", {
      expanded: resolved,
    });
  }

  function setDragging(nextDragging) {
    dragging = Boolean(nextDragging);
    document.body.dataset.dragging = dragging ? "true" : "false";
  }

  function flushDragMove() {
    dragMoveFrame = null;
    if (!dragging || !pendingDragMove) {
      pendingDragMove = null;
      return;
    }
    requestToolbarControl("drag-move", pendingDragMove);
    pendingDragMove = null;
  }

  function scheduleDragMove(event) {
    pendingDragMove = {
      screenX: event.screenX,
      screenY: event.screenY,
    };

    if (dragMoveFrame) {
      return;
    }

    dragMoveFrame = window.requestAnimationFrame(flushDragMove);
  }

  function cancelPendingDragMove() {
    pendingDragMove = null;
    if (dragMoveFrame) {
      window.cancelAnimationFrame(dragMoveFrame);
      dragMoveFrame = null;
    }
  }

  function getMousePayload(event) {
    return {
      screenX: event.screenX,
      screenY: event.screenY,
    };
  }

  function beginDragIfNeeded(event) {
    if (!dragGesture || dragging) {
      return dragging;
    }

    const deltaX = event.screenX - dragGesture.startScreenX;
    const deltaY = event.screenY - dragGesture.startScreenY;
    const movedEnough = Math.hypot(deltaX, deltaY) >= DRAG_START_THRESHOLD;
    if (!movedEnough) {
      return false;
    }

    setDragging(true);
    requestToolbarControl("drag-start", {
      screenX: dragGesture.startScreenX,
      screenY: dragGesture.startScreenY,
    });
    return true;
  }

  function applyVisualState(visualState) {
    if (!visualState || !visualState.meta) {
      return;
    }

    document.documentElement.style.setProperty("--toolbar-color", visualState.meta.color);
    document.documentElement.style.setProperty("--toolbar-glow", visualState.meta.glow);
    document.documentElement.style.setProperty("--toolbar-glow-strong", visualState.meta.glow);
    document.body.dataset.status = visualState.status || "idle";
    if (statusText) {
      statusText.textContent = visualState.label || "Vibe Light";
    }
    if (widget) {
      widget.title = visualState.label;
    }
  }

  if (button) {
    button.addEventListener("click", () => {
      if (window.vibeLightWindow && typeof window.vibeLightWindow.requestClose === "function") {
        window.vibeLightWindow.requestClose({
          source: "toolbar",
          action: "close-overlay",
        });
      }
    });
  }

  if (widget) {
    widget.addEventListener("mouseenter", () => {
      hovering = true;
      document.body.dataset.hovered = "true";
      setExpanded(true);
    });

    widget.addEventListener("mouseleave", () => {
      hovering = false;
      document.body.dataset.hovered = "false";
      if (!dragging) {
        setExpanded(false);
      }
    });
  }

  if (document.body) {
    document.body.addEventListener("mousedown", (event) => {
      if (event.button !== 0 || dragGesture) {
        return;
      }
      if (button && button.contains(event.target)) {
        return;
      }

      dragGesture = {
        startScreenX: event.screenX,
        startScreenY: event.screenY,
      };
      setExpanded(true);

      const handleMouseMove = (moveEvent) => {
        if (!dragGesture) {
          return;
        }
        if (!beginDragIfNeeded(moveEvent)) {
          return;
        }
        scheduleDragMove(moveEvent);
        moveEvent.preventDefault();
      };

      const handleMouseUp = (upEvent) => {
        cancelPendingDragMove();
        if (dragging) {
          requestToolbarControl("drag-end", getMousePayload(upEvent));
        }
        dragGesture = null;
        setDragging(false);
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
        if (!hovering) {
          setExpanded(false);
        }
      };

      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
      event.preventDefault();
    });
  }

  if (window.vibeLightWindow && typeof window.vibeLightWindow.subscribe === "function") {
    window.vibeLightWindow.subscribe(applyVisualState);
    applyVisualState(window.vibeLightWindow.getCurrentState());
  }

  document.body.dataset.expanded = "false";
  document.body.dataset.hovered = "false";
  document.body.dataset.dragging = "false";
  document.body.dataset.status = "idle";
})();
