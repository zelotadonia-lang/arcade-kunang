// The night market's rules: what falls, what it is worth, what ends a life, and how the
// rounds escalate. No drawing here; render.js paints whatever this state holds.
import {
  BAT, BRAVE_RADIUS, FIELD, FIREFLY, LIVES, LOW_CATCH_Y, LOW_MULTIPLIER, PELITA, PLAYER, STAR,
  STEP, STREAK_BONUS, STREAK_BONUS_EVERY, SWARM_EVERY_WAVE, SWARM_SIZE, WAVE, WIND,
} from './config.js';

export const KIND_FIREFLY = 'firefly';
export const KIND_GOLD = 'gold';
export const KIND_BAT = 'bat';
export const KIND_STAR = 'star';
export const KIND_PELITA = 'pelita';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WAVE = 4;
export const EVENT_BRAVE = 8;
export const EVENT_STAR = 16;
export const EVENT_SHIELD = 32;
export const EVENT_SHIELD_BREAK = 64;
export const EVENT_WIND = 128;
export const EVENT_SWARM = 256;

export function createWorld(random) {
  const state = freshState();
  let fireflyTimer = 0.4;
  let batTimer = 2.2;
  let starTimer = STAR.interval * 0.6;
  let pelitaTimer = PELITA.interval * 0.8;

  function freshState() {
    return {
      score: 0,
      best: 0,
      lives: LIVES,
      wave: 1,
      catches: 0,
      streak: 0,
      stars: 0,
      pelitas: 0,
      shield: 0,
      magnet: 0,
      wind: { dir: 1, strength: 0, time: 0, next: WIND.nextSeconds },
      time: 0,
      items: [],
      popups: [],
      particles: [],
      rings: [],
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

  /** Five bats arrive together in a V, announced by a banner. */
  function spawnSwarm() {
    const centre = random.range(320, FIELD.width - 320);
    for (let i = 0; i < SWARM_SIZE; i += 1) {
      const offset = (i - (SWARM_SIZE - 1) / 2) * 90;
      state.items.push({
        kind: KIND_BAT,
        active: true,
        x: Math.max(40, Math.min(FIELD.width - 40, centre + offset)),
        y: -30 - Math.abs(offset) * 0.7,
        radius: BAT.radius,
        speed: waveSpeed(BAT.speed, BAT.speedPerWave) * 0.95,
        phase: random.range(0, Math.PI * 2),
        flap: 0,
      });
    }
  }

  function spawnStarAt(x, y) {
    state.items.push({
      kind: KIND_STAR,
      active: true,
      x,
      y,
      radius: STAR.radius,
      speed: STAR.speed,
      phase: random.range(0, Math.PI * 2),
      swayAmp: 26,
    });
  }

  function spawnPelitaAt(x, y) {
    state.items.push({
      kind: KIND_PELITA,
      active: true,
      x,
      y,
      radius: PELITA.radius,
      speed: PELITA.speed,
      phase: random.range(0, Math.PI * 2),
      swayAmp: 20,
    });
  }

  function addPopup(x, y, text, color) {
    // A label never lands on top of a live one: nudge it up until it has its own line.
    let py = y;
    let guard = 0;
    while (guard < 8 && state.popups.some((p) => Math.abs(p.x - x) < 120 && Math.abs(p.y - py) < 24)) {
      py -= 26;
      guard += 1;
    }
    state.popups.push({ x, y: py, text, color, life: 1 });
  }

  function burst(x, y, color, count, power) {
    for (let i = 0; i < count; i += 1) {
      const angle = random.range(0, Math.PI * 2);
      const speed = random.range(40, power);
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        life: random.range(0.35, 0.7),
        maxLife: 0.7,
        color,
        size: random.range(2, 4.5),
      });
    }
    if (state.particles.length > 220) state.particles.splice(0, state.particles.length - 220);
  }

  function addRing(x, y, color) {
    state.rings.push({ x, y, life: 0.5, maxLife: 0.5, color });
  }

  function catchFirefly(item) {
    const nearBat = state.items.some(
      (other) => other.active && other.kind === KIND_BAT
        && Math.hypot(other.x - item.x, other.y - item.y) < BRAVE_RADIUS,
    );
    const low = item.y >= LOW_CATCH_Y;
    const base = item.kind === KIND_GOLD ? FIREFLY.goldPoints : FIREFLY.points;
    let points = base;
    if (nearBat) points *= 3;
    if (low) points *= LOW_MULTIPLIER;
    state.score += points;
    state.catches += 1;
    state.streak += 1;
    burst(item.x, item.y, item.kind === KIND_GOLD ? '#ffd94d' : '#d8ff5e', nearBat ? 14 : 8, 190);
    addPopup(item.x, item.y - 14, `+${points}`, nearBat ? '#ffd94d' : '#eaff8a');
    if (nearBat) {
      addPopup(item.x, item.y - 40, 'TANGKAPAN BERANI x3', '#ffd94d');
      addRing(item.x, item.y, '#ffd94d');
    }
    if (low) addPopup(item.x, item.y - 64, 'RENDAH x2', '#7ae0c3');
    if (state.streak % STREAK_BONUS_EVERY === 0) {
      state.score += STREAK_BONUS;
      addPopup(item.x, item.y - 88, `RANGKAIAN ${state.streak}  +${STREAK_BONUS}`, '#ffb347');
    }
    if (state.catches % WAVE.catches === 0 && state.wave < WAVE.max) {
      state.wave += 1;
      state.banner = `RONDE ${state.wave} — MAKIN CEPAT!`;
      state.bannerTime = 2.2;
      let events = EVENT_WAVE | (nearBat ? EVENT_BRAVE : 0);
      if (state.wave % SWARM_EVERY_WAVE === 0) {
        spawnSwarm();
        state.banner = `RONDE ${state.wave} — KAWANAN KELELAWAR!`;
        events |= EVENT_SWARM;
      }
      return events;
    }
    return nearBat ? EVENT_BRAVE : 0;
  }

  function catchStar(item) {
    state.score += STAR.points;
    state.stars += 1;
    state.magnet = STAR.magnetSeconds;
    burst(item.x, item.y, '#ffd94d', 18, 260);
    addRing(item.x, item.y, '#ffd94d');
    addPopup(item.x, item.y - 14, `+${STAR.points}`, '#ffd94d');
    addPopup(item.x, item.y - 40, 'BINTANG PASAR!', '#ffd94d');
    return EVENT_STAR;
  }

  function catchPelita(item) {
    state.score += PELITA.points;
    state.pelitas += 1;
    state.shield = 1;
    burst(item.x, item.y, '#7ae0c3', 14, 200);
    addPopup(item.x, item.y - 14, `+${PELITA.points}`, '#7ae0c3');
    addPopup(item.x, item.y - 68, 'PELITA — PERISAI!', '#7ae0c3');
    return EVENT_SHIELD;
  }

  function hitBat(item) {
    if (state.shield > 0) {
      state.shield -= 1;
      state.player.invulnerable = PLAYER.invulnerable;
      state.shake = 0.18;
      state.lastCause = 'Perisai pelita menahan kelelawar!';
      addPopup(state.player.x + PLAYER.width / 2, state.player.y - 20, 'PERISAI MENAHAN!', '#7ae0c3');
      addRing(state.player.x + PLAYER.width / 2, state.player.y + PLAYER.height / 2, '#7ae0c3');
      return EVENT_SHIELD_BREAK;
    }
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
    spawnStarAt,
    spawnPelitaAt,
    reset() {
      const keptBest = state.best;
      const next = freshState();
      next.best = keptBest;
      Object.keys(state).forEach((key) => delete state[key]);
      Object.assign(state, next);
      fireflyTimer = 0.4;
      batTimer = 2.2;
      starTimer = STAR.interval * 0.6;
      pelitaTimer = PELITA.interval * 0.8;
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
      if (state.magnet > 0) state.magnet -= dt;
      player.trail = player.trail.filter((t) => {
        t.life -= dt;
        return t.life > 0;
      });

      // --- the market wind, from wave 3: a gust pushes everything falling sideways ---
      const wind = state.wind;
      if (state.wave >= WIND.startWave) {
        if (wind.time > 0) {
          wind.time -= dt;
        } else {
          wind.next -= dt;
          if (wind.next <= 0) {
            wind.dir = random.next() < 0.5 ? -1 : 1;
            wind.strength = WIND.strength + WIND.strengthPerWave * (state.wave - WIND.startWave);
            wind.time = WIND.gustSeconds;
            wind.next = WIND.nextSeconds;
            events |= EVENT_WIND;
          }
        }
      }
      const windPush = wind.time > 0 ? wind.dir * wind.strength : 0;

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
      starTimer -= dt;
      if (starTimer <= 0 && state.items.length < 72) {
        spawnStarAt(random.range(60, FIELD.width - 60), -20);
        starTimer = STAR.interval * random.range(0.85, 1.2);
      }
      pelitaTimer -= dt;
      if (pelitaTimer <= 0 && state.items.length < 72) {
        spawnPelitaAt(random.range(60, FIELD.width - 60), -20);
        pelitaTimer = PELITA.interval * random.range(0.85, 1.2);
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
          item.x += windPush * 0.5 * dt;
        } else {
          item.x += Math.sin(item.phase) * item.swayAmp * dt;
          item.x += windPush * dt;
          // The magnet pulls fireflies toward the lantern, never bats or power-ups.
          if (state.magnet > 0 && (item.kind === KIND_FIREFLY || item.kind === KIND_GOLD)) {
            const dx = lanternCx - item.x;
            const dy = lanternCy - item.y;
            const dist = Math.hypot(dx, dy);
            if (dist < STAR.magnetRadius && dist > 4) {
              item.x += (dx / dist) * STAR.magnetPull * dt;
              item.y += (dy / dist) * STAR.magnetPull * 0.6 * dt;
            }
          }
        }
        if (item.y - item.radius > FIELD.groundY + 40) {
          item.active = false;
          if (item.kind === KIND_FIREFLY || item.kind === KIND_GOLD) state.streak = 0;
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
          } else if (item.kind === KIND_STAR) {
            events |= catchStar(item);
          } else if (item.kind === KIND_PELITA) {
            events |= catchPelita(item);
          } else {
            events |= catchFirefly(item);
          }
        }
      }
      state.items = state.items.filter((item) => item.active);

      // --- popups, particles, rings, banner, shake ---
      for (const popup of state.popups) {
        popup.y -= 34 * dt;
        popup.life -= dt * 0.9;
      }
      state.popups = state.popups.filter((popup) => popup.life > 0);
      for (const particle of state.particles) {
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.vy += 130 * dt;
        particle.life -= dt;
      }
      state.particles = state.particles.filter((particle) => particle.life > 0);
      for (const ring of state.rings) ring.life -= dt;
      state.rings = state.rings.filter((ring) => ring.life > 0);
      if (state.bannerTime > 0) state.bannerTime -= dt;
      if (state.shake > 0) state.shake -= dt;
      if (state.flash > 0) state.flash -= dt;
      return events;
    },
  };
}

// Re-exported so shots.js can step the world in fixed steps.
export { STEP };
