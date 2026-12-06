// shots.js — autopilot staging for screenshots.
// The game is played by a tiny autopilot that flies the same routes a
// human would: nearest uncharted site, scan it, then the next, then home.
// Staging runs the real update loop, so screenshots are real renders of
// the real game — never a mockup.

import { TUNING, GATE } from './config.js';

// Steer the ship for one frame. Mutates the input object and the route.
export function autopilotStep(world, input) {
  if (world.screen !== 'playing') return;
  if (world.scan) {
    // Hold still while the scan channels.
    world.route = null;
    return;
  }
  // Shove off a drifting rock that is about to scrape the hull.
  const rock = nearestRock(world, 72);
  if (rock) {
    const dx = world.ship.x - rock.x, dy = world.ship.y - rock.y;
    const d = Math.hypot(dx, dy) || 1;
    world.route = { x: world.ship.x + (dx / d) * 90, y: world.ship.y + (dy / d) * 90 };
    return;
  }
  // Flare incoming and nowhere safe: run for the nearest shelter.
  if (world.flare.warned) {
    const shelter = nearestShelter(world);
    if (shelter) {
      world.route = { x: shelter.x, y: shelter.y };
      return;
    }
  }
  const site = nearestUncharted(world);
  if (site) {
    const d = Math.hypot(world.ship.x - site.x, world.ship.y - site.y) - site.r;
    if (d < TUNING.scanRadius - 12) {
      input.scanPressed = true;
      world.route = null;
    } else {
      // Approach to just inside scan range, off the site's right flank
      // (clear of its label, which sits below it).
      world.route = { x: site.x + site.r + 46, y: site.y };
    }
    return;
  }
  // All charted: head for the gate and jump.
  const gd = Math.hypot(world.ship.x - GATE.x, world.ship.y - GATE.y);
  if (world.docked && world.cells >= TUNING.cellsNeeded) {
    input.jumpPressed = true;
    world.route = null;
    return;
  }
  if (gd > 30) world.route = { x: GATE.x, y: GATE.y };
}

function nearestRock(world, maxDist) {
  let best = null, bestD = maxDist;
  for (const a of world.asteroids) {
    const d = Math.hypot(world.ship.x - a.x, world.ship.y - a.y);
    if (d < bestD) { best = a; bestD = d; }
  }
  return best;
}

function nearestUncharted(world) {
  let best = null, bestD = Infinity;
  for (const s of world.sites) {
    if (s.charted) continue;
    const d = Math.hypot(world.ship.x - s.x, world.ship.y - s.y);
    if (d < bestD) { best = s; bestD = d; }
  }
  return best;
}

function nearestShelter(world) {
  // Nearest site or the gate, whichever is closer to the ship.
  let best = { x: GATE.x, y: GATE.y };
  let bestD = Math.hypot(world.ship.x - GATE.x, world.ship.y - GATE.y);
  for (const s of world.sites) {
    const d = Math.hypot(world.ship.x - s.x, world.ship.y - s.y);
    if (d < bestD) { best = s; bestD = d; }
  }
  return best;
}

// True when the staged scene is ready to freeze for its screenshot.
export function shotCondition(kind, world) {
  if (kind === 'start') return world.screen === 'title';
  if (kind === 'play') {
    // Mid-voyage: two sites charted, eight cells banked, en route to the
    // last site, log full. Freeze the moment the route is plotted.
    if (world.stats.scans >= 2 && world.route) return true;
    if (world.time >= 30) return true; // fallback — never hang
    return false;
  }
  if (kind === 'harvest') {
    // Freeze mid-scan, ring half drawn.
    return !!(world.scan && world.scan.progress > 0.35 && world.scan.progress < 0.8);
  }
  if (kind === 'end') {
    return world.screen === 'victory';
  }
  return false;
}
