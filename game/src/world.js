// The night market's rules: what falls, what it is worth, what ends a life, and how the
// rounds escalate. No drawing here; render.js paints whatever this state holds.
import {
  BAT, BRAVE_RADIUS, FIELD, FIREFLY, LIVES, PLAYER, STEP, STREAK_BONUS, STREAK_BONUS_EVERY, WAVE,
} from './config.js';

export const KIND_FIREFLY = 'firefly';
export const KIND_GOLD = 'gold';
export const KIND_BAT = 'bat';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WAVE = 4;
export const EVENT_BRAVE = 8;

export function createWorld(random) {
  const state = freshState();
  let fireflyTimer = 0.4;
  let batTimer = 2.2;

  function freshState() {
    return {
      score: 0,
      best: 0,
      lives: LIVES,
      wave: 1,
      catches: 0,
      streak: 0,
      time: 0,
      items: [],
      popups: [],
      banner: null,
      bannerTime: 0,
      shake: 0,
      flash: 0,
      lastCause: '',
      over: false,
      player: {
        x: FIELD.width / 2 - PLAYER.width / 2,
        y: PLAYER.y,
        width: PLAYER.width,
        height: PLAYER.height,
        dashTime: 0,
        dashCooldown: 0,
        invulnerable: 0,
        facing: 1,
        trail: [],
      },
    };
  }

  function waveSpeed(base, perWave) {
    return base + perWave * (state.wave - 1);
  }

  function spawnFirefly() {
    const gold = random.next() < FIREFLY.goldChance;
    const speed = waveSpeed(FIREFLY.speed, FIREFLY.speedPerWave) * (gold ? FIREFLY.goldSpeed : 1)
      * random.range(0.85, 1.15);
    state.items.push({
      kind: gold ? KIND_GOLD : KIND_FIREFLY,
      active: true,
      x: random.range(30, FIELD.width - 30),
      y: -20,
      radius: gold ? FIREFLY.radius + 3 : FIREFLY.radius,
      speed,
      phase: random.range(0, Math.PI * 2),
      swayAmp: random.range(18, FIREFLY.sway),
    });
  }

  function spawnBat() {
    state.items.push({
      kind: KIND_BAT,
      active: true,
      x: random.range(40, FIELD.width - 40),
      y: -30,
      radius: BAT.radius,
      speed: waveSpeed(BAT.speed, BAT.speedPerWave) * random.range(0.9, 1.1),
      phase: random.range(0, Math.PI * 2),
      flap: 0,
    });
  }

  function addPopup(x, y, text, color) {
    state.popups.push({ x, y, text, color, life: 1 });
  }

  function catchFirefly(item) {
    const nearBat = state.items.some(
      (other) => other.active && other.kind === KIND_BAT
        && Math.hypot(other.x - item.x, other.y - item.y) < BRAVE_RADIUS,
    );
    const base = item.kind === KIND_GOLD ? FIREFLY.goldPoints : FIREFLY.points;
    const points = nearBat ? base * 3 : base;
    state.score += points;
    state.catches += 1;
    state.streak += 1;
    addPopup(item.x, item.y - 14, `+${points}`, nearBat ? '#ffd94d' : '#eaff8a');
    if (nearBat) addPopup(item.x, item.y - 40, 'TANGKAPAN BERANI x3', '#ffd94d');
    if (state.streak % STREAK_BONUS_EVERY === 0) {
      state.score += STREAK_BONUS;
      addPopup(item.x, item.y - 64, `RANGKAIAN ${state.streak}  +${STREAK_BONUS}`, '#ffb347');
    }
    if (state.catches % WAVE.catches === 0 && state.wave < WAVE.max) {
      state.wave += 1;
      state.banner = `RONDE ${state.wave} — MAKIN CEPAT!`;
      state.bannerTime = 2.2;
      return EVENT_WAVE | (nearBat ? EVENT_BRAVE : 0);
    }
    return nearBat ? EVENT_BRAVE : 0;
  }

  function hitBat(item) {
    state.lives -= 1;
    state.streak = 0;
    state.player.invulnerable = PLAYER.invulnerable;
    state.shake = 0.35;
    state.flash = 0.4;
    state.lastCause = 'Kelelawar memadamkan lampionmu!';
    addPopup(state.player.x + PLAYER.width / 2, state.player.y - 20, '−1 LAMPION', '#ff5a6e');
    if (state.lives <= 0) {
      state.over = true;
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  return {
    state,
    reset() {
      const keptBest = state.best;
      const next = freshState();
      next.best = keptBest;
      Object.keys(state).forEach((key) => delete state[key]);
      Object.assign(state, next);
      fireflyTimer = 0.4;
      batTimer = 2.2;
    },
    /** Advance one fixed step. `steer` is -1/0/1, `mouseX` overrides it, `dash` starts a dash. */
    step(dt, steer, mouseX, dash) {
      if (state.over) return 0;
      let events = 0;
      state.time += dt;
      const player = state.player;

      // --- the lantern ---
      const speed = player.dashTime > 0 ? PLAYER.dashSpeed : PLAYER.speed;
      if (mouseX !== null && mouseX !== undefined) {
        const target = Math.max(0, Math.min(FIELD.width - player.width, mouseX - player.width / 2));
        const maxMove = speed * dt;
        player.x += Math.max(-maxMove, Math.min(maxMove, target - player.x));
      } else if (steer !== 0) {
        player.x = Math.max(0, Math.min(FIELD.width - player.width, player.x + steer * speed * dt));
        player.facing = steer;
      }
      if (dash && player.dashCooldown <= 0 && player.dashTime <= 0) {
        player.dashTime = PLAYER.dashTime;
        player.dashCooldown = PLAYER.dashCooldown;
      }
      if (player.dashTime > 0) {
        player.dashTime -= dt;
        player.trail.unshift({ x: player.x, life: 0.25 });
      }
      if (player.dashCooldown > 0) player.dashCooldown -= dt;
      if (player.invulnerable > 0) player.invulnerable -= dt;
      player.trail = player.trail.filter((t) => {
        t.life -= dt;
        return t.life > 0;
      });

      // --- spawning, faster and busier every wave ---
      const fireflyInterval = Math.max(
        FIREFLY.minInterval,
        FIREFLY.interval * Math.pow(FIREFLY.intervalScale, state.wave - 1),
      );
      fireflyTimer -= dt;
      if (fireflyTimer <= 0 && state.items.length < 72) {
        spawnFirefly();
        fireflyTimer = fireflyInterval * random.range(0.7, 1.3);
      }
      const batInterval = Math.max(
        BAT.minInterval,
        BAT.interval * Math.pow(BAT.intervalScale, state.wave - 1),
      );
      batTimer -= dt;
      if (batTimer <= 0 && state.items.length < 72) {
        spawnBat();
        batTimer = batInterval * random.range(0.8, 1.25);
      }

      // --- falling things ---
      const lanternCx = player.x + player.width / 2;
      const lanternCy = player.y + player.height / 2;
      for (const item of state.items) {
        if (!item.active) continue;
        item.y += item.speed * dt;
        item.phase += dt * FIREFLY.swaySpeed;
        if (item.kind === KIND_BAT) {
          item.flap += dt * 14;
          const steerTo = Math.max(-1, Math.min(1, (lanternCx - item.x) / 160));
          item.x += steerTo * (BAT.steer + BAT.steerPerWave * (state.wave - 1)) * dt;
        } else {
          item.x += Math.sin(item.phase) * item.swayAmp * dt;
        }
        if (item.y - item.radius > FIELD.groundY + 40) {
          item.active = false;
          if (item.kind !== KIND_BAT) state.streak = 0; // a lost firefly breaks the streak
          continue;
        }
        const dx = item.x - lanternCx;
        const dy = item.y - lanternCy;
        const reachX = player.width / 2 + item.radius;
        const reachY = player.height / 2 + item.radius;
        if (Math.abs(dx) < reachX && Math.abs(dy) < reachY) {
          item.active = false;
          if (item.kind === KIND_BAT) {
            if (player.invulnerable <= 0) events |= hitBat(item);
            else item.active = true; // a bat passes through a blinking lantern
          } else {
            events |= catchFirefly(item);
          }
        }
      }
      state.items = state.items.filter((item) => item.active);

      // --- popups, banner, shake ---
      for (const popup of state.popups) {
        popup.y -= 34 * dt;
        popup.life -= dt * 0.9;
      }
      state.popups = state.popups.filter((popup) => popup.life > 0);
      if (state.bannerTime > 0) state.bannerTime -= dt;
      if (state.shake > 0) state.shake -= dt;
      if (state.flash > 0) state.flash -= dt;
      return events;
    },
  };
}

// Re-exported so shots.js can step the world in fixed steps.
export { STEP };
