"use strict";

const assert = require("assert");
const { buildOverlayBounds } = require("../lib/utils");

function assertClosedBounds(displayMetrics, requestedThickness) {
  const overlayBounds = buildOverlayBounds(displayMetrics, requestedThickness);
  const screen = displayMetrics.bounds || displayMetrics;
  const thickness = overlayBounds.top.height;

  assert.strictEqual(overlayBounds.top.x, screen.x);
  assert.strictEqual(overlayBounds.top.y, screen.y);
  assert.strictEqual(overlayBounds.top.width, screen.width);
  assert.strictEqual(overlayBounds.top.height, thickness);

  assert.strictEqual(overlayBounds.bottom.x, screen.x);
  assert.strictEqual(overlayBounds.bottom.y, screen.y + screen.height - thickness);
  assert.strictEqual(overlayBounds.bottom.width, screen.width);
  assert.strictEqual(overlayBounds.bottom.height, thickness);

  ["left", "right"].forEach((side) => {
    const vertical = overlayBounds[side];
    assert.strictEqual(vertical.y, overlayBounds.top.y + overlayBounds.top.height);
    assert.strictEqual(vertical.height, screen.height - thickness * 2);
    assert.strictEqual(vertical.y + vertical.height, overlayBounds.bottom.y);
    assert.ok(vertical.height >= 0);
  });

  assert.strictEqual(overlayBounds.left.x, screen.x);
  assert.strictEqual(overlayBounds.left.width, thickness);
  assert.strictEqual(overlayBounds.right.x, screen.x + screen.width - thickness);
  assert.strictEqual(overlayBounds.right.width, thickness);
  assert.ok(overlayBounds.left.x + overlayBounds.left.width <= overlayBounds.right.x);
}

[
  {
    name: "default display",
    display: {
      bounds: { x: 0, y: 0, width: 1440, height: 900 },
      workArea: { x: 0, y: 25, width: 1440, height: 875 },
    },
  },
  {
    name: "offset display",
    display: {
      bounds: { x: -1920, y: 0, width: 1920, height: 1080 },
      workArea: { x: -1920, y: 32, width: 1920, height: 1048 },
    },
  },
  {
    name: "small display",
    display: {
      bounds: { x: 0, y: 0, width: 48, height: 42 },
      workArea: { x: 4, y: 6, width: 40, height: 30 },
    },
  },
].forEach((scenario) => {
  [5, 10, 30, 80].forEach((thickness) => {
    assertClosedBounds(scenario.display, thickness);
  });
  console.log("ok - " + scenario.name);
});
