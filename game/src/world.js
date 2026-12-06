// world.js — the simulation for The Ember Drift.
// One screen of state, one update step. No rendering here.

import { VIEW, TUNING, SITES, GATE, SHIP, LOG_CAP } from './config.js';
import { mulberry32, range } from './random.js';

export function fmtTime(s) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return m + ':' + String(sec).padStart(2, '0');
}

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 150; i++) {
    stars.push({
      x: rng() * VIEW.w, y: rng() * VIEW.h,
      r: range(rng, 0.6, 2.1), tw: range(rng, 0, Math.PI * 2),
      warm: rng() < 0.22,
    });
  }
  // A few soft nebula blobs for the storybook watercolour feel.
  const nebulae = [];
  for (let i = 0; i < 7; i++) {
    nebulae.push({
      x: range(rng, 80, VIEW.w - 80), y: range(rng, 60, VIEW.h - 60),
      r: range(rng, 90, 210), hue: rng(),
    });
  }
  const asteroids = [];
  for (let i = 0; i < TUNING.asteroidCount; i++) {
    let x, y, ok = false, tries = 0;
    while (!ok && tries++ < 40) {
      x = range(rng, 40, VIEW.w - 40);
      y = range(rng, 40, VIEW.h - 40);
      ok = Math.hypot(x - SHIP.startX, y - SHIP.startY) > 130 &&
        SITES.every((s) => Math.hypot(x - s.x, y - s.y) > s.r + 60) &&
        Math.hypot(x - GATE.x, y - GATE.y) > 110;
    }
    asteroids.push({
      x, y,
      vx: range(rng, -14, 14), vy: range(rng, -10, 10),
      r: range(rng, 7, 15), rot: range(rng, 0, Math.PI * 2),
      vr: range(rng, -0.4, 0.4),
      crags: Array.from({ length: 7 }, () => range(rng, 0.7, 1.15)),
    });
  }
  return {
    seed,
    time: 0,
    screen: 'title',
    ship: { x: SHIP.startX, y: SHIP.startY, vx: 0, vy: 0, angle: -Math.PI / 2 },
    fuel: TUNING.fuelMax,
    hull: TUNING.hullMax,
    shield: 0,
    cells: 0,
    sites: SITES.map((s) => ({ ...s, charted: false })),
    log: [],
    stars, nebulae, asteroids,
    route: null,
    scan: null, // { site, progress }
    docked: false,
    invuln: 0,
    shake: 0,
    flare: { nextAt: TUNING.flareFirstAt, warned: false },
    victoryTime: 0,
    gameOverReason: '',
    stats: { scans: 0, flaresSurvived: 0, asteroidsHit: 0 },
    pipQuip: '',
  };
}

export function chartedCount(world) {
  return world.sites.filter((s) => s.charted).length;
}

export function addLog(world, text) {
  world.log.push({ t: world.time, text });
  if (world.log.length > 40) world.log.shift();
}

export function lastLog(world, n = LOG_CAP) {
  return world.log.slice(-n);
}

function nearestSite(world, x, y, maxDist) {
  let best = null, bestD = maxDist;
  for (const s of world.sites) {
    const d = Math.hypot(x - s.x, y - s.y) - s.r;
    if (d < bestD) { best = s; bestD = d; }
  }
  return best;
}

function inFlareShelter(world) {
  if (world.docked) return 'the jump gate';
  for (const s of world.sites) {
    if (Math.hypot(world.ship.x - s.x, world.ship.y - s.y) < s.r + 70) {
      return s.name;
    }
  }
  return null;
}

export function update(world, input, dt) {
  if (world.screen !== 'playing') return;
  world.time += dt;
  const ship = world.ship;

  // --- steering: keys win, otherwise follow the plotted route ---
  let thrust = false;
  let ax = 0, ay = 0;
  const k = input.keys;
  if (k.has('up') || k.has('w')) { ay -= 1; }
  if (k.has('down') || k.has('s')) { ay += 1; }
  if (k.has('left') || k.has('a')) { ax -= 1; }
  if (k.has('right') || k.has('d')) { ax += 1; }
  if (ax !== 0 || ay !== 0) {
    const len = Math.hypot(ax, ay);
    ax /= len; ay /= len;
    ship.angle = Math.atan2(ay, ax);
    thrust = true;
    world.route = null; // manual flying cancels the plotted route
  } else if (world.route) {
    const dx = world.route.x - ship.x;
    const dy = world.route.y - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 16) {
      world.route = null;
    } else {
      const want = Math.atan2(dy, dx);
      let diff = want - ship.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const step = Math.max(-TUNING.turnRate * dt, Math.min(TUNING.turnRate * dt, diff));
      ship.angle += step;
      if (Math.abs(diff) < 0.9) {
        ax = Math.cos(ship.angle); ay = Math.sin(ship.angle);
        thrust = true;
      }
    }
  }
  if (thrust) {
    ship.vx += ax * TUNING.shipAccel * dt;
    ship.vy += ay * TUNING.shipAccel * dt;
    world.fuel = Math.max(0, world.fuel - TUNING.fuelThrustDrain * dt);
  } else {
    world.fuel = Math.max(0, world.fuel - TUNING.fuelIdleDrain * dt);
  }
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > TUNING.shipMaxSpeed) {
    ship.vx *= TUNING.shipMaxSpeed / speed;
    ship.vy *= TUNING.shipMaxSpeed / speed;
  }
  const damp = Math.max(0, 1 - TUNING.shipDrag * dt);
  ship.vx *= damp; ship.vy *= damp;
  // Station-keeping while a scan channels: the Lantern holds still so the
  // scan does not break from drift.
  if (world.scan) {
    const hold = Math.max(0, 1 - 2.6 * dt);
    ship.vx *= hold; ship.vy *= hold;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Soft walls: the Reach is charted space; bounce gently at the edges.
  if (ship.x < 24) { ship.x = 24; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > VIEW.w - 24) { ship.x = VIEW.w - 24; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < 24) { ship.y = 24; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > VIEW.h - 24) { ship.y = VIEW.h - 24; ship.vy = -Math.abs(ship.vy) * 0.4; }

  // --- docking at the jump gate ---
  const gateD = Math.hypot(ship.x - GATE.x, ship.y - GATE.y);
  world.docked = gateD < TUNING.gateDockRadius;
  if (world.docked) {
    world.fuel = Math.min(TUNING.fuelMax, world.fuel + TUNING.fuelGateRegen * dt);
  }

  // --- click a site / press E to scan ---
  if (input.scanPressed || input.clickedSite) {
    const site = input.clickedSite
      ? world.sites.find((s) => s.id === input.clickedSite)
      : nearestSite(world, ship.x, ship.y, TUNING.scanRadius);
    if (site && !site.charted && !world.scan) {
      const d = Math.hypot(ship.x - site.x, ship.y - site.y) - site.r;
      if (d < TUNING.scanRadius) {
        world.scan = { site, progress: 0 };
        addLog(world, 'Scanning ' + site.name + '…');
      } else if (input.clickedSite) {
        // Too far: plot a route there instead — helpful, not punishing.
        world.route = { x: site.x, y: site.y - site.r - 40 };
      }
    }
    input.scanPressed = false;
    input.clickedSite = null;
  }

  // --- scanning channel ---
  if (world.scan) {
    const s = world.scan.site;
    const d = Math.hypot(ship.x - s.x, ship.y - s.y) - s.r;
    if (d > TUNING.scanRadius + 12) {
      addLog(world, 'Scan broken — moved off ' + s.name + '.');
      world.scan = null;
    } else {
      world.scan.progress += dt / TUNING.scanTime;
      if (world.scan.progress >= 1) {
        s.charted = true;
        world.cells += s.yield;
        if (s.shield) world.shield += s.shield;
        world.stats.scans++;
        for (const line of s.found) addLog(world, line);
        world.pipQuip = 'Pip approves.';
        world.scan = null;
      }
    }
  }

  // --- click the gate / press J to jump home ---
  if ((input.jumpPressed || input.clickedGate) && world.docked && world.cells >= TUNING.cellsNeeded) {
    world.screen = 'victory';
    world.victoryTime = world.time;
    addLog(world, 'Jump drive ignited — homeward bound. Pip is already asleep.');
    input.jumpPressed = false;
    input.clickedGate = false;
    return;
  }
  input.jumpPressed = false;
  input.clickedGate = false;

  // --- asteroids ---
  for (const a of world.asteroids) {
    a.x += a.vx * dt; a.y += a.vy * dt; a.rot += a.vr * dt;
    if (a.x < -30) a.x = VIEW.w + 30; if (a.x > VIEW.w + 30) a.x = -30;
    if (a.y < -30) a.y = VIEW.h + 30; if (a.y > VIEW.h + 30) a.y = -30;
    const d = Math.hypot(ship.x - a.x, ship.y - a.y);
    if (d < a.r + TUNING.shipRadius && world.invuln <= 0) {
      world.hull = Math.max(0, world.hull - TUNING.asteroidDamage);
      world.stats.asteroidsHit++;
      world.invuln = 1.6;
      world.shake = 0.45;
      const nx = (ship.x - a.x) / (d || 1), ny = (ship.y - a.y) / (d || 1);
      ship.vx += nx * 170; ship.vy += ny * 170;
      addLog(world, 'Hull scrape — asteroid. Pip did not approve.');
    }
  }
  if (world.invuln > 0) world.invuln -= dt;
  if (world.shake > 0) world.shake -= dt;

  // --- the dying star's flares ---
  const fl = world.flare;
  if (!fl.warned && world.time >= fl.nextAt - TUNING.flareWarn) {
    fl.warned = true;
    addLog(world, 'FLARE WARNING — the Ember is about to breathe. Find shelter.');
  }
  if (world.time >= fl.nextAt) {
    const shelter = inFlareShelter(world);
    if (shelter) {
      addLog(world, 'Flare washed over the Reach — sheltered in the lee of ' + shelter + '.');
      world.stats.flaresSurvived++;
    } else if (world.shield > 0) {
      world.shield -= 1;
      addLog(world, 'Flare hit — the Choir crystals drank it. Shield spent.');
      world.stats.flaresSurvived++;
    } else {
      world.hull = Math.max(0, world.hull - TUNING.flareDamage);
      world.shake = 0.6;
      addLog(world, 'Flare hit the Lantern bare — hull −' + TUNING.flareDamage + '.');
    }
    fl.nextAt += TUNING.flareEvery;
    fl.warned = false;
  }

  // --- endings ---
  if (world.hull <= 0) {
    world.screen = 'gameover';
    world.gameOverReason = 'hull';
    addLog(world, 'The Lantern broke apart in the dark.');
  } else if (world.fuel <= 0 && !world.docked) {
    world.screen = 'gameover';
    world.gameOverReason = 'adrift';
    addLog(world, 'Fuel spent. The Lantern drifts, lantern dark.');
  }

  // Clear one-shot pointer flags.
  if (input.clickedPoint) {
    world.route = { x: input.clickedPoint.x, y: input.clickedPoint.y };
    input.clickedPoint = null;
  }
}

export function startGame(world) {
  world.screen = 'playing';
  addLog(world, "Lantern lit. Chart the Reach, bank 12 light-cells, and jump home.");
  addLog(world, 'Pip has claimed the warmest vent. As is proper.');
}
