// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 668 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  width: 92,
  height: 30,
  speed: 620,
  dashSpeed: 1450,
  dashTime: 0.18,
  dashCooldown: 1.2,
  invulnerable: 1.6,
  y: 606,
};

export const LIVES = 3;

/** A caught firefly is worth this; a golden one is worth GOLD_POINTS. */
export const FIREFLY = {
  radius: 11,
  speed: 120,
  speedPerWave: 16,
  sway: 42,
  swaySpeed: 1.6,
  interval: 0.62,
  intervalScale: 0.92,
  minInterval: 0.24,
  points: 10,
  goldChance: 0.12,
  goldPoints: 50,
  goldSpeed: 1.45,
};

/** Bats cost a life on touch. They drift toward the lantern's x as they fall. */
export const BAT = {
  radius: 20,
  speed: 210,
  speedPerWave: 22,
  interval: 3.4,
  intervalScale: 0.86,
  minInterval: 1.1,
  steer: 55,
  steerPerWave: 9,
};

/** Catching a firefly while a bat is this close pays triple: the risk reward. */
export const BRAVE_RADIUS = 130;

/** Every STREAK_BONUS_EVERY catches in a row (no firefly lost) pays a bonus. */
export const STREAK_BONUS_EVERY = 5;
export const STREAK_BONUS = 25;

/** Catches needed to advance one wave; speeds and spawn rates stop growing at MAX_WAVE. */
export const WAVE = { catches: 20, max: 12 };

/** How many falling things can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 72;

export const PALETTE = {
  skyTop: '#0b0e2a',
  skyMid: '#1b1745',
  skyLow: '#3a2350',
  ground: '#241a33',
  stall: '#2e2140',
  stallAwningA: '#c94f5e',
  stallAwningB: '#e8a33d',
  lantern: '#ffb347',
  lanternCore: '#ffe9a8',
  lanternRim: '#d97b2b',
  firefly: '#d8ff5e',
  fireflyGlow: '#eaff8a',
  gold: '#ffd94d',
  bat: '#241a38',
  batWing: '#3a2a5c',
  batEye: '#ff4d5e',
  text: '#fff6df',
  muted: '#b9aed6',
  danger: '#ff5a6e',
  panel: '#171233',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'kunang.best';
