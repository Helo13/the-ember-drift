// config.js — tuning, palette and world data for The Ember Drift.
// A cozy storybook space-salvage game: one pilot, one ship's cat (Pip),
// three sites to chart, twelve light-cells to jump home.

export const VIEW = { w: 1280, h: 720 };

// Palette: deep space navy, warm amber, teal glow.
export const PALETTE = {
  space: '#0a1128',
  spaceDeep: '#060a1c',
  star: '#e8f0ff',
  amber: '#f5b942',
  amberDim: '#c98f2e',
  teal: '#2dd4bf',
  tealGlow: '#5eead4',
  pale: '#dbe7f3',
  green: '#7ed957',
  greenDeep: '#2f7d4f',
  orange: '#ff8c42',
  rust: '#b4552d',
  cream: '#f7ead0',
  red: '#ff6b5e',
  brass: '#d9a441',
  hudBg: 'rgba(6, 12, 30, 0.72)',
  hudLine: 'rgba(245, 185, 66, 0.45)',
};

export const TUNING = {
  shipRadius: 13,
  shipAccel: 190, // px/s^2 while thrusting
  shipMaxSpeed: 100,
  shipDrag: 0.55, // velocity damping per second
  turnRate: 4.4, // rad/s auto-steer
  fuelMax: 100,
  fuelThrustDrain: 0.9, // per second while thrusting
  fuelIdleDrain: 0.12, // per second (life support)
  fuelGateRegen: 12, // per second while docked at the gate
  hullMax: 100,
  asteroidDamage: 8,
  asteroidCount: 10,
  scanRadius: 105, // must be within this of a site to scan
  scanTime: 3.0, // seconds to channel a scan/harvest
  cellsNeeded: 12,
  flareFirstAt: 78, // seconds until the first flare
  flareEvery: 58, // seconds between flares
  flareWarn: 9, // seconds of warning before a flare lands
  flareDamage: 14,
  gateRadius: 52,
  gateDockRadius: 58,
};

// The three chartable sites of Kestrel Reach.
export const SITES = [
  {
    id: 'thessaly',
    name: 'Thessaly Green',
    kind: 'planet',
    x: 296, y: 478, r: 54,
    color: '#7ed957', deep: '#2f7d4f', glow: '#9be37a',
    yield: 4,
    blurb: 'A green water world, asleep under lamp-plants.',
    found: [
      'Found: freshwater ice on Thessaly Green — 4 light-cells banked.',
      'Lamp-plants glow beneath the ice. Pip approves.',
    ],
  },
  {
    id: 'cinder',
    name: 'Cinder Forge',
    kind: 'station',
    x: 984, y: 408, r: 46,
    color: '#ff8c42', deep: '#b4552d', glow: '#ffb27a',
    yield: 4,
    blurb: 'A derelict forge-station, still warm at the seams.',
    found: [
      'Salvaged a gyro ring at Cinder Forge. Pip approves.',
      '4 light-cells recovered from the dead cells.',
    ],
  },
  {
    id: 'pale',
    name: 'The Pale Choir',
    kind: 'moon',
    x: 640, y: 148, r: 40,
    color: '#dbe7f3', deep: '#8fa3bd', glow: '#f2f7ff',
    yield: 4,
    shield: 1, // singing crystals tune the shield
    blurb: 'A pale ice moon that hums when the wind finds it.',
    found: [
      'The Pale Choir sings — crystals tuned. Shield +1.',
      '4 light-cells banked. The hum follows the ship home.',
    ],
  },
];

export const GATE = {
  name: 'Jump Gate',
  x: 640, y: 588, r: 52,
};

export const SHIP = {
  name: "SS Wayfinder's Lantern",
  startX: 600, startY: 512,
};

export const LOG_CAP = 4; // lines shown in the ship's log panel
