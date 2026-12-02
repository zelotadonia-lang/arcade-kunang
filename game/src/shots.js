// The screenshot scenes behind ?shot=cover|play|title|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (chase the lowest firefly, keep clear of bats), so the frame is what a short game really
// looks like and the same seed always gives the same frame.
import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER, KIND_BAT } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const COVER_SECONDS = 22;
const PLAY_SECONDS = 46;
const TITLE_SECONDS = 4;
const END_LIMIT_SECONDS = 600;
/**
 * How far ahead, in seconds, the autopilot checks each way it could move: the cover and
 * play scenes look well ahead and keep all their lives; the end scene looks only a moment
 * ahead, so it is caught out once the bats speed up, as a hurried player is.
 */
const HORIZON_PLAY = 0.8;
const HORIZON_END = 0.22;
const SAMPLE = 1 / 30;
const DIRECTIONS = [0, -1, 1];
/** Extra room, each side, it keeps between the lantern and a bat. */
const MARGIN = 14;

/** Seconds until moving in `direction` (-1, 0, 1) runs the lantern into a bat; Infinity when it never does. */
function timeToHit(state, direction, horizon) {
  const player = state.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - player.width, Math.max(0, player.x + direction * PLAYER.speed * t));
    for (const item of state.items) {
      if (!item.active || item.kind !== KIND_BAT) continue;
      const y = item.y + item.speed * t;
      if (y + item.radius > player.y && y - item.radius < player.y + player.height
        && item.x < x + player.width + MARGIN && item.x + item.radius > x - MARGIN) return t;
    }
  }
  return Infinity;
}

/** Of the safe ways to move, the one toward the lowest firefly (or the centre). */
function autopilot(state, horizon) {
  const player = state.player;
  let fly = null;
  for (const item of state.items) {
    if (item.active && item.kind !== KIND_BAT && (fly === null || item.y > fly.y)) fly = item;
  }
  const target = fly === null ? FIELD.width / 2 : fly.x;
  const centre = player.x + player.width / 2;
  const wanted = target > centre + 10 ? 1 : target < centre - 10 ? -1 : 0;
  let best = wanted;
  let bestTime = timeToHit(state, wanted, horizon);
  for (const direction of DIRECTIONS) {
    if (bestTime === Infinity) break;
    const time = timeToHit(state, direction, horizon);
    if (time > bestTime) {
      bestTime = time;
      best = direction;
    }
  }
  return best;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best score
 * to show. Any unknown name stages the title.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'title') {
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) world.step(STEP, 0, null, false);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'end') {
    for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
      if (world.step(STEP, autopilot(world.state, HORIZON_END), null, false) & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  const limit = name === 'play' ? PLAY_SECONDS : COVER_SECONDS;
  // Three seconds before the frame, drop a market star and a pelita right above the
  // lantern, so the cover shows the magnet and the shield the player actually earns.
  const stageAt = Math.floor((limit - 3) / STEP);
  for (let i = 0; i < limit / STEP; i += 1) {
    if (i === stageAt) {
      const centre = world.state.player.x + world.state.player.width / 2;
      // Far apart and at different heights, so the two catches land a second apart
      // and their popups never stack on one another in the frame.
      world.spawnStarAt(Math.max(60, centre - 150), 380);
      world.spawnPelitaAt(Math.min(FIELD.width - 60, centre + 150), 480);
    }
    if (world.step(STEP, autopilot(world.state, HORIZON_PLAY), null, false) & EVENT_OVER) break;
  }
  return { screen: SCREEN_PLAY, best: world.state.score };
}
