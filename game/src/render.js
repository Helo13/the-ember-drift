// render.js — every pixel of The Ember Drift.
// Cozy storybook look: deep navy space, warm amber, teal glow,
// watercolour planets, sharp stars, brass HUD lines.

import { VIEW, PALETTE, TUNING, GATE, SHIP, LOG_CAP } from './config.js';
import { lastLog, chartedCount, fmtTime } from './world.js';

const P = PALETTE;

// ---------- helpers ----------
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, label, text) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0) {
    roundRect(ctx, x, y, Math.max(h, w * frac), h, h / 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(247,234,208,0.35)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.stroke();
  ctx.fillStyle = P.cream;
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y - 8);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w, y - 8);
}

// ---------- background ----------
function drawBackground(ctx, world, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#0d1734');
  g.addColorStop(0.55, P.space);
  g.addColorStop(1, P.spaceDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  // Soft nebula washes.
  for (const n of world.nebulae) {
    const hue = n.hue;
    const col = hue < 0.4 ? '45, 212, 191' : hue < 0.7 ? '245, 185, 66' : '126, 87, 190';
    const rg = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    rg.addColorStop(0, `rgba(${col},0.07)`);
    rg.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = rg;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }

  // The Ember — the dying star, top-left, always watching.
  const ex = 66, ey = 52;
  const flareGlow = world.flare.warned ? 0.55 + 0.35 * Math.sin(t * 9) : 0.3;
  const eg = ctx.createRadialGradient(ex, ey, 0, ex, ey, 190);
  eg.addColorStop(0, `rgba(255, 176, 66, ${0.55 + flareGlow * 0.4})`);
  eg.addColorStop(0.25, `rgba(255, 140, 66, ${0.28})`);
  eg.addColorStop(1, 'rgba(255, 140, 66, 0)');
  ctx.fillStyle = eg;
  ctx.fillRect(ex - 190, ey - 190, 380, 380);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(ex, ey, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.arc(ex, ey, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = P.cream;
  ctx.font = 'italic 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('the Ember — a dying star', ex + 28, ey + 5);

  // Stars, twinkling.
  for (const s of world.stars) {
    const a = 0.45 + 0.4 * Math.sin(t * 1.6 + s.tw);
    ctx.fillStyle = s.warm ? `rgba(255, 226, 170, ${a})` : `rgba(232, 240, 255, ${a})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
}

// ---------- sites ----------
function watercolorPlanet(ctx, s, t) {
  ctx.save();
  ctx.shadowColor = s.glow;
  ctx.shadowBlur = 26;
  const g = ctx.createRadialGradient(s.x - s.r * 0.35, s.y - s.r * 0.4, s.r * 0.1, s.x, s.y, s.r);
  g.addColorStop(0, s.glow);
  g.addColorStop(0.45, s.color);
  g.addColorStop(1, s.deep);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  // Watercolour washes, clipped to the disc.
  ctx.clip();
  const washes = [
    [0.3, -0.25, 0.55, s.deep], [-0.35, 0.3, 0.5, s.glow],
    [0.15, 0.4, 0.4, 'rgba(255,255,255,0.25)'], [-0.1, -0.45, 0.35, s.deep],
  ];
  for (const [dx, dy, rr, col] of washes) {
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(s.x + dx * s.r, s.y + dy * s.r, rr * s.r, rr * s.r * 0.7, dx, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Rim light.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(s.x, s.y, s.r - 1, -2.4, -0.6); ctx.stroke();
  ctx.restore();
}

function drawStation(ctx, s, t) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.shadowColor = s.glow; ctx.shadowBlur = 22;
  ctx.strokeStyle = s.color; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.arc(0, 0, s.r * 0.72, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = P.brass; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, 0, s.r * 0.72, 0, Math.PI * 2); ctx.stroke();
  // Docked modules around the ring.
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + t * 0.08;
    const mx = Math.cos(a) * s.r * 0.72, my = Math.sin(a) * s.r * 0.72;
    ctx.fillStyle = i % 2 ? '#3a2a1c' : '#54351f';
    ctx.strokeStyle = P.brass; ctx.lineWidth = 1.5;
    ctx.save(); ctx.translate(mx, my); ctx.rotate(a);
    roundRect(ctx, -9, -6, 18, 12, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255, 200, 120, 0.9)';
    ctx.fillRect(-4, -2, 8, 4);
    ctx.restore();
  }
  // Core.
  ctx.fillStyle = '#2b1d12';
  ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = P.amber; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = P.amber;
  ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawMoon(ctx, s, t) {
  ctx.save();
  ctx.shadowColor = s.glow; ctx.shadowBlur = 24;
  const g = ctx.createRadialGradient(s.x - s.r * 0.3, s.y - s.r * 0.35, s.r * 0.1, s.x, s.y, s.r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.5, s.color);
  g.addColorStop(1, s.deep);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.clip();
  // Craters.
  ctx.fillStyle = 'rgba(143, 163, 189, 0.5)';
  const craters = [[-0.3, 0.1, 0.22], [0.25, -0.3, 0.16], [0.35, 0.3, 0.13], [-0.05, -0.45, 0.1]];
  for (const [dx, dy, rr] of craters) {
    ctx.beginPath(); ctx.arc(s.x + dx * s.r, s.y + dy * s.r, rr * s.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // The Choir's song — faint expanding rings.
  ctx.save();
  ctx.strokeStyle = `rgba(219, 231, 243, ${0.25 + 0.15 * Math.sin(t * 2)})`;
  ctx.lineWidth = 1.5;
  const phase = (t * 0.25) % 1;
  ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 8 + phase * 26, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(219, 231, 243, 0.14)';
  ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 8 + ((phase + 0.5) % 1) * 26, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function drawSites(ctx, world, t, input, showLabels) {
  for (const s of world.sites) {
    if (s.kind === 'planet') watercolorPlanet(ctx, s, t);
    else if (s.kind === 'station') drawStation(ctx, s, t);
    else drawMoon(ctx, s, t);

    // Hover ring when the pointer is near.
    const hov = showLabels && Math.hypot(input.pointer.x - s.x, input.pointer.y - s.y) < s.r + 16;
    if (hov && world.screen === 'playing') {
      ctx.strokeStyle = 'rgba(247, 234, 208, 0.7)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 10, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }

    // Label + status (hidden behind title/end overlays).
    if (showLabels) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.fillStyle = s.charted ? P.tealGlow : P.cream;
      ctx.fillText(s.name + (s.charted ? '  ✓ charted' : ''), s.x, s.y + s.r + 20);
      ctx.font = 'italic 11px Georgia, serif';
      ctx.fillStyle = 'rgba(247, 234, 208, 0.75)';
      ctx.fillText(s.blurb, s.x, s.y + s.r + 36);
    }

    // Scan progress ring.
    if (world.scan && world.scan.site.id === s.id) {
      const p = world.scan.progress;
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.25)';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 18, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = P.teal;
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 18, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.stroke();
      ctx.fillStyle = P.tealGlow;
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.fillText('SCANNING… ' + Math.round(p * 100) + '%', s.x, s.y - s.r - 14);
    }
  }
}

// ---------- jump gate ----------
function drawGate(ctx, world, t) {
  const ready = world.cells >= TUNING.cellsNeeded;
  ctx.save();
  ctx.translate(GATE.x, GATE.y);
  const pulse = ready ? 0.7 + 0.3 * Math.sin(t * 4) : 0.35;
  ctx.shadowColor = ready ? P.teal : P.brass;
  ctx.shadowBlur = ready ? 30 * pulse : 14;
  ctx.strokeStyle = ready ? P.teal : P.brass;
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(0, 0, GATE.r - 8, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  // Rotating dashed ring.
  ctx.strokeStyle = ready ? P.tealGlow : 'rgba(217, 164, 65, 0.8)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -t * 24;
  ctx.beginPath(); ctx.arc(0, 0, GATE.r + 2, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  // Inner swirl.
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, GATE.r - 12);
  g.addColorStop(0, ready ? 'rgba(94, 234, 212, 0.85)' : 'rgba(217, 164, 65, 0.35)');
  g.addColorStop(1, 'rgba(6, 10, 28, 0.1)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, GATE.r - 12, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Gate label and dock prompts live only while playing (or after the
  // end): on the title screen they would clutter the big ship art.
  if (world.screen === 'title') return;
  ctx.textAlign = 'center';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillStyle = ready ? P.tealGlow : P.cream;
  // Label above the gate: the ship's log panel covers the space below it.
  ctx.fillText(GATE.name + (ready ? ' — READY' : ''), GATE.x, GATE.y - GATE.r - 34);
  if (world.docked && ready) {
    ctx.fillStyle = P.tealGlow;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText('JUMP DRIVE READY — press J or click the gate', GATE.x, GATE.y - GATE.r - 16);
  } else if (world.docked) {
    ctx.fillStyle = P.cream;
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('Docked — refuelling…  (' + world.cells + '/' + TUNING.cellsNeeded + ' light-cells)', GATE.x, GATE.y - GATE.r - 16);
  }
}

// ---------- asteroids ----------
function drawAsteroids(ctx, world) {
  for (const a of world.asteroids) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.rot);
    ctx.fillStyle = '#6b6f7d';
    ctx.strokeStyle = '#3d4152';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < a.crags.length; i++) {
      const ang = (i / a.crags.length) * Math.PI * 2;
      const rr = a.r * a.crags[i];
      if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.arc(-a.r * 0.25, -a.r * 0.3, a.r * 0.35, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

// ---------- route + ship ----------
function drawRoute(ctx, world, t) {
  if (!world.route || world.screen !== 'playing') return;
  ctx.save();
  ctx.strokeStyle = P.amber;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.lineDashOffset = -t * 30;
  ctx.beginPath();
  ctx.moveTo(world.ship.x, world.ship.y);
  ctx.lineTo(world.route.x, world.route.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = P.amber;
  ctx.beginPath(); ctx.arc(world.route.x, world.route.y, 5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = P.cream;
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(world.route.x, world.route.y, 9, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function drawShip(ctx, world, t, thrusting) {
  const s = world.ship;
  ctx.save();
  ctx.translate(s.x, s.y);
  if (world.invuln > 0 && Math.floor(t * 14) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.rotate(s.angle);
  // Engine flame.
  if (thrusting) {
    const fl = 16 + 8 * Math.sin(t * 32);
    const fg = ctx.createLinearGradient(-14, 0, -14 - fl, 0);
    fg.addColorStop(0, 'rgba(255, 200, 90, 0.95)');
    fg.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-12, -5); ctx.lineTo(-14 - fl, 0); ctx.lineTo(-12, 5);
    ctx.closePath(); ctx.fill();
  }
  // Hull — a patched little skiff.
  ctx.fillStyle = '#f7ead0';
  ctx.strokeStyle = P.brass;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(15, 0); ctx.lineTo(4, -8); ctx.lineTo(-11, -7);
  ctx.lineTo(-14, 0); ctx.lineTo(-11, 7); ctx.lineTo(4, 8);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // Brass telescope array.
  ctx.fillStyle = P.brass;
  ctx.fillRect(-2, -10, 10, 3);
  ctx.beginPath(); ctx.arc(9, -8.5, 2.5, 0, Math.PI * 2); ctx.fill();
  // Cockpit window.
  ctx.fillStyle = P.teal;
  ctx.beginPath(); ctx.arc(5, 0, 3.5, 0, Math.PI * 2); ctx.fill();
  // Emerald stern lamp — the Lantern's namesake.
  ctx.save();
  ctx.shadowColor = '#34d399'; ctx.shadowBlur = 10;
  ctx.fillStyle = '#34d399';
  ctx.beginPath(); ctx.arc(-13, 0, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.restore();
}

// ---------- HUD ----------
function drawPip(ctx, x, y) {
  // Pip, the ship's cat — small amber head, forever supervising.
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = P.amber;
  ctx.beginPath(); ctx.moveTo(-9, -4); ctx.lineTo(-6, -13); ctx.lineTo(-1, -6); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(9, -4); ctx.lineTo(6, -13); ctx.lineTo(1, -6); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0a1128';
  ctx.beginPath(); ctx.arc(-3.5, -1, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(3.5, -1, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#0a1128'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(0, 3, 2.5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = P.cream;
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Pip', x, y + 22);
}

function drawHUD(ctx, world, t) {
  ctx.save();
  // Top bar.
  ctx.fillStyle = P.hudBg;
  ctx.fillRect(0, 0, VIEW.w, 58);
  ctx.strokeStyle = P.hudLine;
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, 58); ctx.lineTo(VIEW.w, 58); ctx.stroke();

  // Light-cells (left).
  ctx.fillStyle = P.cream;
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LIGHT-CELLS', 16, 20);
  for (let i = 0; i < TUNING.cellsNeeded; i++) {
    const cx = 20 + i * 17, cy = 38;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    if (i < world.cells) {
      ctx.fillStyle = P.amber;
      ctx.shadowColor = P.amber; ctx.shadowBlur = 8;
    } else {
      ctx.fillStyle = 'rgba(247, 234, 208, 0.14)';
    }
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();
  }
  ctx.fillStyle = world.cells >= TUNING.cellsNeeded ? P.tealGlow : P.cream;
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText(world.cells + ' / ' + TUNING.cellsNeeded, 20 + 12 * 17 + 8, 42);

  // Fuel + hull (centre).
  bar(ctx, 480, 30, 150, 9, world.fuel / TUNING.fuelMax, P.amber, 'FUEL', Math.round(world.fuel) + '%');
  bar(ctx, 660, 30, 150, 9, world.hull / TUNING.hullMax, world.hull > 30 ? P.teal : P.red, 'HULL', Math.round(world.hull) + '%');
  // Shield pips.
  ctx.fillStyle = P.cream;
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SHIELD', 830, 22);
  for (let i = 0; i < 2; i++) {
    ctx.beginPath(); ctx.arc(888 + i * 20, 34, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < world.shield ? P.tealGlow : 'rgba(247,234,208,0.14)';
    ctx.fill();
  }

  // Flare timer (right).
  const fl = world.flare;
  const until = Math.max(0, fl.nextAt - world.time);
  const warn = fl.warned;
  ctx.textAlign = 'right';
  ctx.fillStyle = warn ? P.red : P.cream;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText((warn ? '⚠ FLARE IN ' : 'NEXT FLARE ') + fmtTime(until), 1180, 26);
  ctx.fillStyle = 'rgba(247, 234, 208, 0.75)';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('charted ' + chartedCount(world) + '/3  ·  ' + fmtTime(world.time), 1180, 44);
  drawPip(ctx, 1225, 30);

  // Flare warning banner.
  if (warn) {
    ctx.fillStyle = `rgba(255, 107, 94, ${0.16 + 0.08 * Math.sin(t * 8)})`;
    ctx.fillRect(0, 58, VIEW.w, 30);
    ctx.fillStyle = P.red;
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠  THE EMBER IS ABOUT TO BREATHE — find shelter at a site or the gate  ⚠', VIEW.w / 2, 78);
  }

  // Log panel (bottom).
  ctx.fillStyle = P.hudBg;
  ctx.fillRect(0, VIEW.h - 84, VIEW.w, 84);
  ctx.strokeStyle = P.hudLine;
  ctx.beginPath(); ctx.moveTo(0, VIEW.h - 84); ctx.lineTo(VIEW.w, VIEW.h - 84); ctx.stroke();
  ctx.fillStyle = P.amber;
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText("SHIP'S LOG — SS WAYFINDER'S LANTERN", 16, VIEW.h - 66);
  ctx.font = '13px Georgia, serif';
  const lines = lastLog(world, LOG_CAP);
  lines.forEach((entry, i) => {
    ctx.fillStyle = i === lines.length - 1 ? P.cream : 'rgba(247, 234, 208, 0.6)';
    ctx.fillText('· ' + entry.text, 16, VIEW.h - 48 + i * 15);
  });
  // Objective + hints (right of the log).
  ctx.textAlign = 'right';
  ctx.fillStyle = P.tealGlow;
  ctx.font = '600 12px system-ui, sans-serif';
  const goal = world.cells >= TUNING.cellsNeeded
    ? 'Return to the Jump Gate and press J — home is waiting.'
    : 'Plot a route, scan the three sites, bank 12 light-cells.';
  ctx.fillText(goal, VIEW.w - 16, VIEW.h - 66);
  ctx.fillStyle = 'rgba(247, 234, 208, 0.65)';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('click: plot route / scan site  ·  WASD: fly  ·  E: scan  ·  P: pause  ·  M: mute', VIEW.w - 16, VIEW.h - 46);
  if (world.pipQuip) {
    ctx.fillStyle = P.amber;
    ctx.font = 'italic 12px Georgia, serif';
    ctx.fillText(world.pipQuip, VIEW.w - 16, VIEW.h - 26);
  }
  ctx.restore();
}

// ---------- screens ----------
function overlay(ctx, alpha) {
  ctx.fillStyle = `rgba(6, 10, 28, ${alpha})`;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

function drawTitle(ctx, world, t) {
  overlay(ctx, 0.66);
  ctx.textAlign = 'center';
  ctx.fillStyle = P.amber;
  ctx.font = '700 64px Georgia, serif';
  ctx.shadowColor = P.amber; ctx.shadowBlur = 28;
  ctx.fillText('THE EMBER DRIFT', VIEW.w / 2, 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = P.cream;
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('A salvage story in Kestrel Reach', VIEW.w / 2, 250);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = 'rgba(247, 234, 208, 0.85)';
  ctx.fillText('One pilot. One patched-up skiff. One ship’s cat named Pip.', VIEW.w / 2, 290);
  ctx.fillText('The star is dying — chart three sites, bank 12 light-cells, and jump home', VIEW.w / 2, 314);
  ctx.fillText('before the flares take the Lantern.', VIEW.w / 2, 338);

  // Big ship illustration, sailing under the title.
  ctx.save();
  ctx.translate(VIEW.w / 2, 425);
  ctx.scale(2.8, 2.8);
  drawShip(ctx, { ship: { x: 0, y: 0, angle: -Math.PI / 2, vx: 0, vy: 0 }, invuln: 0 }, t, true);
  ctx.restore();

  ctx.fillStyle = P.tealGlow;
  ctx.font = '700 18px system-ui, sans-serif';
  const blink = 0.6 + 0.4 * Math.sin(t * 4);
  ctx.globalAlpha = blink;
  ctx.fillText('— CLICK OR PRESS ENTER TO LAUNCH —', VIEW.w / 2, 520);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(247, 234, 208, 0.7)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('click a glowing site to fly there and scan it  ·  WASD / arrows fly by hand  ·  E scans  ·  J jumps home', VIEW.w / 2, 556);
  ctx.fillText('Flare season is coming. Shelter in the lee of a world, or behind the Choir’s shield.', VIEW.w / 2, 580);
}

function drawEnd(ctx, world, victory) {
  overlay(ctx, 0.55);
  ctx.textAlign = 'center';
  if (victory) {
    ctx.fillStyle = P.tealGlow;
    ctx.font = '700 56px Georgia, serif';
    ctx.shadowColor = P.teal; ctx.shadowBlur = 26;
    ctx.fillText('HOMEWARD BOUND', VIEW.w / 2, 250);
    ctx.shadowBlur = 0;
    ctx.fillStyle = P.cream;
    ctx.font = 'italic 20px Georgia, serif';
    ctx.fillText('The jump drive sings. Kestrel Reach falls behind like a story told.', VIEW.w / 2, 292);
  } else {
    ctx.fillStyle = P.red;
    ctx.font = '700 56px Georgia, serif';
    ctx.fillText('THE LANTERN GOES DARK', VIEW.w / 2, 250);
    ctx.fillStyle = P.cream;
    ctx.font = 'italic 20px Georgia, serif';
    const reason = world.gameOverReason === 'adrift'
      ? 'Fuel spent. The Lantern drifts, lantern dark — Pip keeps watch anyway.'
      : 'The hull gave out under the Reach. The Ember keeps the Lantern’s light now.';
    ctx.fillText(reason, VIEW.w / 2, 292);
  }
  ctx.fillStyle = P.amber;
  ctx.font = '700 16px system-ui, sans-serif';
  const mins = fmtTime(world.victoryTime || world.time);
  ctx.fillText(
    `time ${mins}  ·  sites charted ${chartedCount(world)}/3  ·  light-cells ${world.cells}/${TUNING.cellsNeeded}  ·  hull ${Math.round(world.hull)}%  ·  flares weathered ${world.stats.flaresSurvived}`,
    VIEW.w / 2, 350,
  );
  ctx.fillStyle = P.cream;
  ctx.font = '15px Georgia, serif';
  ctx.fillText('Pip has already curled up in the warmest vent. As is proper.', VIEW.w / 2, 392);
  ctx.fillStyle = P.tealGlow;
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText('— PRESS R OR CLICK TO SAIL AGAIN —', VIEW.w / 2, 452);
}

// ---------- main entry ----------
export function render(ctx, world, opts) {
  const t = opts.time;
  const thrusting = opts.thrusting;
  ctx.save();
  if (world.shake > 0) {
    const mag = world.shake * 9;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  drawBackground(ctx, world, t);
  drawGate(ctx, world, t);
  drawSites(ctx, world, t, opts.input, world.screen === 'playing');
  drawAsteroids(ctx, world);
  drawRoute(ctx, world, t);
  if (world.screen !== 'title') drawShip(ctx, world, t, thrusting);
  ctx.restore();

  if (world.screen === 'playing' || world.screen === 'victory' || world.screen === 'gameover') {
    drawHUD(ctx, world, t);
  }
  if (world.screen === 'title') drawTitle(ctx, world, t);
  if (world.screen === 'victory') drawEnd(ctx, world, true);
  if (world.screen === 'gameover') drawEnd(ctx, world, false);
  if (opts.paused && world.screen === 'playing') {
    overlay(ctx, 0.5);
    ctx.fillStyle = P.cream;
    ctx.font = '700 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW.w / 2, VIEW.h / 2 - 8);
    ctx.font = '16px Georgia, serif';
    ctx.fillText('P to resume — Pip is napping on the controls.', VIEW.w / 2, VIEW.h / 2 + 28);
  }
}
