// input.js — keyboard + mouse for The Ember Drift.
// Click empty space to plot a dashed route, click a site to fly there
// and scan it, click the gate (or press J) to jump home when ready.
// WASD / arrows fly manually. E scans, P pauses, M mutes, R restarts.

import { VIEW, GATE } from './config.js';

export function createInput() {
  return {
    keys: new Set(),
    pointer: { x: VIEW.w / 2, y: VIEW.h / 2 },
    clickedPoint: null,
    clickedSite: null,
    clickedGate: false,
    scanPressed: false,
    jumpPressed: false,
    pausePressed: false,
    startPressed: false,
    restartPressed: false,
    mutePressed: false,
  };
}

function toLogical(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (clientX - rect.left) * (VIEW.w / rect.width),
    y: (clientY - rect.top) * (VIEW.h / rect.height),
  };
}

export function attachInput(canvas, getWorld, input) {
  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      e.preventDefault();
    }
    if (key === 'enter' || key === ' ') input.startPressed = true;
    if (key === 'e') input.scanPressed = true;
    if (key === 'j') input.jumpPressed = true;
    if (key === 'p') input.pausePressed = true;
    if (key === 'r') input.restartPressed = true;
    if (key === 'm') input.mutePressed = true;
    input.keys.add(key);
  });
  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.key.toLowerCase());
  });

  canvas.addEventListener('pointermove', (e) => {
    input.pointer = toLogical(canvas, e.clientX, e.clientY);
  });
  canvas.addEventListener('pointerdown', (e) => {
    const p = toLogical(canvas, e.clientX, e.clientY);
    input.pointer = p;
    const world = getWorld();
    if (world.screen === 'title' || world.screen === 'victory' || world.screen === 'gameover') {
      input.startPressed = true;
      return;
    }
    // Clicking a site: scan if close, otherwise plot a route to it.
    for (const s of world.sites) {
      if (Math.hypot(p.x - s.x, p.y - s.y) < s.r + 14) {
        input.clickedSite = s.id;
        return;
      }
    }
    if (Math.hypot(p.x - GATE.x, p.y - GATE.y) < GATE.r + 8) {
      input.clickedGate = true;
      return;
    }
    input.clickedPoint = p;
  });
  // Keep focus so keys work after a click.
  canvas.addEventListener('pointerdown', () => canvas.focus());
}
