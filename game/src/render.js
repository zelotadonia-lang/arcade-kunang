// Everything the eye sees: the night market, the lantern, the falling things, the HUD and
// the title / pause / game-over screens. One idea rules it: warm light against a dark night —
// everything glowing is good, everything dark with red eyes is danger.
import { FIELD, PALETTE, FONT, PLAYER, STAR } from './config.js';
import { createRandom } from './random.js';
import { KIND_BAT, KIND_GOLD, KIND_PELITA, KIND_STAR } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const BULB_COLORS = ['#ffd94d', '#ff8a7a', '#7ae0c3', '#ff9ecf', '#8ab4ff'];

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const rng = createRandom(99);
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({ x: rng.range(0, FIELD.width), y: rng.range(0, 340), r: rng.range(0.6, 2.1), p: rng.range(0, 6.28) });
  }
  const bulbs = [];
  for (let i = 0; i < 26; i += 1) {
    const t = i / 25;
    bulbs.push({ x: 60 + t * (FIELD.width - 120), y: 78 + Math.sin(t * Math.PI) * 26, c: BULB_COLORS[i % BULB_COLORS.length] });
  }

  function fit() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = FIELD.width;
    canvas.height = FIELD.height;
    canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
    canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
  }
  fit();
  window.addEventListener('resize', fit);

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawSky(time) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.55, PALETTE.skyMid);
    grad.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const star of stars) {
      const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(time * 0.9 + star.p));
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = '#fff8d6';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Moon with a warm halo.
    const moon = ctx.createRadialGradient(1120, 92, 8, 1120, 92, 90);
    moon.addColorStop(0, 'rgba(255, 240, 190, 0.9)');
    moon.addColorStop(0.35, 'rgba(255, 240, 190, 0.25)');
    moon.addColorStop(1, 'rgba(255, 240, 190, 0)');
    ctx.fillStyle = moon;
    ctx.fillRect(1010, 0, 220, 200);
    ctx.fillStyle = '#ffefc0';
    ctx.beginPath();
    ctx.arc(1120, 92, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(220, 190, 130, 0.5)';
    ctx.beginPath();
    ctx.arc(1108, 84, 7, 0, Math.PI * 2);
    ctx.arc(1132, 102, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawStringLights(time) {
    ctx.strokeStyle = 'rgba(20, 14, 40, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(40, 52);
    ctx.quadraticCurveTo(FIELD.width / 2, 130, FIELD.width - 40, 52);
    ctx.stroke();
    for (const bulb of bulbs) {
      const glow = 0.7 + 0.3 * Math.sin(time * 2 + bulb.x * 0.05);
      ctx.globalAlpha = glow;
      ctx.fillStyle = bulb.c;
      ctx.beginPath();
      ctx.arc(bulb.x, bulb.y + 8, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = glow * 0.25;
      ctx.beginPath();
      ctx.arc(bulb.x, bulb.y + 8, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawMarket() {
    // Distant rooftops.
    ctx.fillStyle = '#1a1230';
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.lineTo(0, 520);
    ctx.lineTo(90, 520);
    ctx.lineTo(130, 480);
    ctx.lineTo(180, 520);
    ctx.lineTo(300, 520);
    ctx.lineTo(330, 492);
    ctx.lineTo(380, 520);
    ctx.lineTo(520, 520);
    ctx.lineTo(520, 560);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(FIELD.width, 560);
    ctx.lineTo(FIELD.width, 512);
    ctx.lineTo(1190, 512);
    ctx.lineTo(1150, 476);
    ctx.lineTo(1100, 512);
    ctx.lineTo(980, 512);
    ctx.lineTo(980, 560);
    ctx.closePath();
    ctx.fill();
    // Two stalls with striped awnings, left and right.
    drawStall(36, 560, 210, PALETTE.stallAwningA, PALETTE.stallAwningB);
    drawStall(FIELD.width - 246, 560, 210, PALETTE.stallAwningB, PALETTE.stallAwningA);
    // Ground.
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = 'rgba(255, 179, 71, 0.12)';
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 3);
  }

  function drawStall(x, y, w, colorA, colorB) {
    ctx.fillStyle = PALETTE.stall;
    ctx.fillRect(x, y + 34, w, FIELD.groundY - y - 34);
    for (let i = 0; i < 6; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
      ctx.fillRect(x + (i * w) / 6, y, w / 6, 34);
    }
    ctx.fillStyle = 'rgba(255, 220, 140, 0.9)';
    ctx.fillRect(x + 14, y + 48, 34, 22);
    ctx.fillRect(x + w - 52, y + 48, 34, 22);
  }

  function drawFirefly(item, time) {
    const gold = item.kind === KIND_GOLD;
    const pulse = 0.75 + 0.25 * Math.sin(time * 6 + item.phase * 3);
    const glowR = item.radius * 3.4 * pulse;
    const glow = ctx.createRadialGradient(item.x, item.y, 1, item.x, item.y, glowR);
    glow.addColorStop(0, gold ? 'rgba(255, 217, 77, 0.85)' : 'rgba(216, 255, 94, 0.8)');
    glow.addColorStop(1, 'rgba(216, 255, 94, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(item.x - glowR, item.y - glowR, glowR * 2, glowR * 2);
    // Wings.
    const flap = Math.sin(time * 22 + item.phase) * 0.6;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(item.x - item.radius * 0.7, item.y - item.radius * 0.5 - flap * 3, 6, 3, -0.5, 0, Math.PI * 2);
    ctx.ellipse(item.x + item.radius * 0.7, item.y - item.radius * 0.5 + flap * 3, 6, 3, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = gold ? PALETTE.gold : PALETTE.firefly;
    ctx.beginPath();
    ctx.arc(item.x, item.y, item.radius * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffbe0';
    ctx.beginPath();
    ctx.arc(item.x - 2, item.y - 2, item.radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawStar(item, time) {
    const pulse = 0.8 + 0.2 * Math.sin(time * 5 + item.phase);
    const r = item.radius * 2.1 * pulse;
    const glow = ctx.createRadialGradient(item.x, item.y, 1, item.x, item.y, r * 2.4);
    glow.addColorStop(0, 'rgba(255, 217, 77, 0.85)');
    glow.addColorStop(1, 'rgba(255, 217, 77, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(item.x - r * 2.4, item.y - r * 2.4, r * 4.8, r * 4.8);
    // Eight-point star: the market's own prize, impossible to mistake for a firefly.
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    for (let i = 0; i < 16; i += 1) {
      const angle = (i * Math.PI) / 8 - Math.PI / 2;
      const rad = i % 2 === 0 ? r : r * 0.42;
      const px = item.x + Math.cos(angle) * rad;
      const py = item.y + Math.sin(angle) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff6cf';
    ctx.beginPath();
    ctx.arc(item.x, item.y, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPelita(item, time) {
    const flicker = 0.85 + 0.15 * Math.sin(time * 8 + item.phase);
    const glow = ctx.createRadialGradient(item.x, item.y, 1, item.x, item.y, 52 * flicker);
    glow.addColorStop(0, 'rgba(122, 224, 195, 0.55)');
    glow.addColorStop(1, 'rgba(122, 224, 195, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(item.x - 52, item.y - 52, 104, 104);
    // A small oil lamp: teal glass body, brass cap, green flame.
    ctx.fillStyle = '#2f8f7a';
    ctx.beginPath();
    ctx.ellipse(item.x, item.y + 4, 13, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7ae0c3';
    ctx.beginPath();
    ctx.ellipse(item.x, item.y + 4, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a33d';
    ctx.fillRect(item.x - 4, item.y - 12, 8, 6);
    ctx.fillStyle = '#eaffd0';
    ctx.beginPath();
    ctx.ellipse(item.x, item.y - 14, 3.4, 6 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBat(item, time) {
    const flap = Math.sin(item.flap);
    ctx.fillStyle = PALETTE.batWing;
    ctx.beginPath();
    ctx.moveTo(item.x - 8, item.y);
    ctx.quadraticCurveTo(item.x - 34, item.y - 26 - flap * 14, item.x - 46, item.y + 4 - flap * 8);
    ctx.quadraticCurveTo(item.x - 26, item.y + 12, item.x - 8, item.y + 8);
    ctx.closePath();
    ctx.moveTo(item.x + 8, item.y);
    ctx.quadraticCurveTo(item.x + 34, item.y - 26 - flap * 14, item.x + 46, item.y + 4 - flap * 8);
    ctx.quadraticCurveTo(item.x + 26, item.y + 12, item.x + 8, item.y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.bat;
    ctx.beginPath();
    ctx.ellipse(item.x, item.y, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    // Ears and red eyes: the nearest threat reads at a glance.
    ctx.beginPath();
    ctx.moveTo(item.x - 10, item.y - 8);
    ctx.lineTo(item.x - 13, item.y - 18);
    ctx.lineTo(item.x - 4, item.y - 11);
    ctx.moveTo(item.x + 10, item.y - 8);
    ctx.lineTo(item.x + 13, item.y - 18);
    ctx.lineTo(item.x + 4, item.y - 11);
    ctx.fill();
    ctx.fillStyle = PALETTE.batEye;
    ctx.beginPath();
    ctx.arc(item.x - 5, item.y - 2, 2.6, 0, Math.PI * 2);
    ctx.arc(item.x + 5, item.y - 2, 2.6, 0, Math.PI * 2);
    ctx.fill();
    void time;
  }

  function drawLantern(x, y, w, h, time, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const flicker = 0.85 + 0.15 * Math.sin(time * 9) * Math.sin(time * 5.3);
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 110 * flicker);
    glow.addColorStop(0, 'rgba(255, 179, 71, 0.5)');
    glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 110, cy - 110, 220, 220);
    // Body: warm paper with ribs.
    ctx.fillStyle = PALETTE.lantern;
    roundRect(x, y, w, h, 14);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 233, 168, 0.85)';
    roundRect(x + 10, y + 4, w - 20, h - 8, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(217, 123, 43, 0.7)';
    ctx.lineWidth = 2;
    for (let i = 1; i < 5; i += 1) {
      const lx = x + (i * w) / 5;
      ctx.beginPath();
      ctx.moveTo(lx, y + 3);
      ctx.lineTo(lx, y + h - 3);
      ctx.stroke();
    }
    // Caps and handle.
    ctx.fillStyle = PALETTE.lanternRim;
    ctx.fillRect(cx - 16, y - 7, 32, 8);
    ctx.fillRect(cx - 16, y + h - 1, 32, 8);
    ctx.strokeStyle = PALETTE.lanternRim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, y - 7, 14, Math.PI, 0);
    ctx.stroke();
    ctx.restore();
  }

  function drawMiniLantern(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = PALETTE.lantern;
    roundRect(-11, -8, 22, 16, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.lanternCore;
    roundRect(-7, -5, 14, 10, 4);
    ctx.fill();
    ctx.fillStyle = PALETTE.lanternRim;
    ctx.fillRect(-5, -11, 10, 3);
    ctx.fillRect(-5, 8, 10, 3);
    ctx.restore();
  }

  function drawParticles(state) {
    for (const particle of state.particles) {
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const ring of state.rings) {
      const frac = 1 - ring.life / ring.maxLife;
      ctx.globalAlpha = Math.max(0, ring.life / ring.maxLife);
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, 12 + frac * 70, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawWind(state, time) {
    const wind = state.wind;
    if (wind.time <= 0) return;
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = '#cfe8ff';
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i += 1) {
      const y = 120 + ((i * 47 + Math.floor(time * 340)) % 480);
      const x = ((i * 173 + time * 420 * wind.dir) % 1400 + 1400) % 1400 - 60;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 46 * wind.dir, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHud(state, best) {
    // Top bar: wave left, score centre, lives right.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 26px ${FONT}`;
    ctx.fillText(`RONDE ${state.wave}`, 28, 52);
    ctx.font = `600 15px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`TANGKAPAN ${state.catches}`, 28, 76);
    if (state.streak >= 2) {
      ctx.fillStyle = '#ffb347';
      ctx.font = `800 15px ${FONT}`;
      ctx.fillText(`RANGKAIAN x${state.streak}`, 28, 100);
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText('S K O R', FIELD.width / 2, 30);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 46px ${FONT}`;
    ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 72);
    ctx.textAlign = 'right';
    for (let i = 0; i < 3; i += 1) {
      const lx = FIELD.width - 44 - i * 40;
      if (i < state.lives) drawMiniLantern(lx, 46, 1);
      else {
        ctx.save();
        ctx.globalAlpha = 0.25;
        drawMiniLantern(lx, 46, 1);
        ctx.restore();
        ctx.strokeStyle = PALETTE.danger;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(lx - 10, 36);
        ctx.lineTo(lx + 10, 56);
        ctx.moveTo(lx + 10, 36);
        ctx.lineTo(lx - 10, 56);
        ctx.stroke();
      }
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 14px ${FONT}`;
    ctx.fillText(`TERBAIK ${Math.max(best, state.score)}`, FIELD.width - 28, 84);
    // Shield: a lit pelita beside the lives while it lasts.
    if (state.shield > 0) {
      ctx.fillStyle = '#7ae0c3';
      ctx.font = `800 14px ${FONT}`;
      ctx.fillText('PERISAI', FIELD.width - 28, 108);
      ctx.beginPath();
      ctx.ellipse(FIELD.width - 96, 104, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Wind, while a gust runs: an arrow under the score, so the push is never a surprise.
    if (state.wind.time > 0) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#cfe8ff';
      ctx.font = `800 18px ${FONT}`;
      const arrows = state.wind.dir > 0 ? 'ANGIN  → → →' : '← ← ←  ANGIN';
      ctx.fillText(arrows, FIELD.width / 2, 104);
    }
    // Magnet bar, bottom left: the seconds it has left, draining as it runs.
    if (state.magnet > 0) {
      const frac = Math.max(0, Math.min(1, state.magnet / STAR.magnetSeconds));
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffd94d';
      ctx.font = `800 13px ${FONT}`;
      ctx.fillText(`MAGNET ${state.magnet.toFixed(1)} dtk`, 28, FIELD.height - 24);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      roundRect(28, FIELD.height - 16, 120, 6, 3);
      ctx.fill();
      ctx.fillStyle = '#ffd94d';
      roundRect(28, FIELD.height - 16, 120 * frac, 6, 3);
      ctx.fill();
    }
    // Dash cooldown pill, bottom right.
    const player = state.player;
    const ready = player.dashCooldown <= 0;
    const frac = ready ? 1 : 1 - player.dashCooldown / 1.2;
    ctx.textAlign = 'right';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillStyle = ready ? '#ffb347' : PALETTE.muted;
    ctx.fillText(ready ? 'SPASI — DASH SIAP' : 'DASH…', FIELD.width - 28, FIELD.height - 24);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    roundRect(FIELD.width - 148, FIELD.height - 16, 120, 6, 3);
    ctx.fill();
    ctx.fillStyle = ready ? '#ffb347' : '#8b93a3';
    roundRect(FIELD.width - 148, FIELD.height - 16, 120 * frac, 6, 3);
    ctx.fill();
  }

  function drawPopups(state) {
    ctx.textAlign = 'center';
    for (const popup of state.popups) {
      ctx.globalAlpha = Math.max(0, Math.min(1, popup.life));
      ctx.font = `800 22px ${FONT}`;
      ctx.fillStyle = popup.color;
      ctx.fillText(popup.text, popup.x, popup.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawBanner(state) {
    if (!state.banner || state.bannerTime <= 0) return;
    const alpha = Math.min(1, state.bannerTime);
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.font = `800 44px ${FONT}`;
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(state.banner, FIELD.width / 2, 190);
    ctx.globalAlpha = 1;
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(11, 14, 42, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb347';
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText('P A S A R   M A L A M  •  S E N J A', FIELD.width / 2, 168);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `900 120px ${FONT}`;
    ctx.fillText('KUNANG', FIELD.width / 2, 292);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText('Lampion Pasar Malam', FIELD.width / 2, 336);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 21px ${FONT}`;
    ctx.fillText('Tangkap kunang, hindari kelelawar — tangkapan berani dekat kelelawar = x3', FIELD.width / 2, 396);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = `600 19px ${FONT}`;
    ctx.fillText('Bintang Pasar = magnet 6 detik  •  Pelita = perisai  •  tangkap rendah dekat tanah = x2', FIELD.width / 2, 428);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText('← → atau mouse: gerak   •   SPASI: dash   •   P: jeda   •   M: suara', FIELD.width / 2, 460);
    const blink = 0.65 + 0.35 * Math.sin(state.time * 4);
    ctx.globalAlpha = blink;
    ctx.fillStyle = '#ffd94d';
    ctx.font = `800 26px ${FONT}`;
    ctx.fillText('TEKAN ENTER — MULAI', FIELD.width / 2, 500);
    ctx.globalAlpha = 1;
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 17px ${FONT}`;
      ctx.fillText(`Skor terbaik: ${best}`, FIELD.width / 2, 540);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(11, 14, 42, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 54px ${FONT}`;
    ctx.fillText('JEDA', FIELD.width / 2, 340);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 20px ${FONT}`;
    ctx.fillText('Tekan P untuk lanjut', FIELD.width / 2, 384);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(11, 14, 42, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const panelW = 640;
    const panelH = 400;
    const px = (FIELD.width - panelW) / 2;
    const py = 150;
    ctx.fillStyle = PALETTE.panel;
    roundRect(px, py, panelW, panelH, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 179, 71, 0.55)';
    ctx.lineWidth = 2;
    roundRect(px, py, panelW, panelH, 18);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = `900 52px ${FONT}`;
    ctx.fillText('LAMPION PADAM', FIELD.width / 2, py + 72);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 16px ${FONT}`;
    ctx.fillText('S K O R   A K H I R', FIELD.width / 2, py + 116);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 74px ${FONT}`;
    ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, py + 192);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 19px ${FONT}`;
    ctx.fillText(`Ronde ${state.wave}  •  ${state.catches} kunang  •  ${state.stars} bintang  •  Terbaik ${Math.max(best, state.score)}`, FIELD.width / 2, py + 236);
    ctx.fillStyle = '#ff9aa8';
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText(state.lastCause || 'Lampionmu padam di pasar malam.', FIELD.width / 2, py + 272);
    const blink = 0.65 + 0.35 * Math.sin(state.time * 4);
    ctx.globalAlpha = blink;
    ctx.fillStyle = '#ffd94d';
    ctx.font = `800 24px ${FONT}`;
    ctx.fillText('TEKAN R / ENTER — MAIN LAGI', FIELD.width / 2, py + 330);
    ctx.globalAlpha = 1;
  }

  return {
    draw(state, screen, best) {
      ctx.save();
      if (state.shake > 0) {
        const mag = state.shake * 22;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }
      const time = state.time;
      drawSky(time);
      drawStringLights(time);
      drawMarket();
      drawWind(state, time);
      const player = state.player;
      for (const ghost of player.trail) {
        ctx.globalAlpha = ghost.life * 1.6;
        drawLantern(player.x, player.y, player.width, player.height, time, 0.35);
      }
      ctx.globalAlpha = 1;
      for (const item of state.items) {
        if (item.kind === KIND_BAT) drawBat(item, time);
        else if (item.kind === KIND_STAR) drawStar(item, time);
        else if (item.kind === KIND_PELITA) drawPelita(item, time);
        else drawFirefly(item, time);
      }
      const blinkOff = player.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
      if (!blinkOff) drawLantern(player.x, player.y, player.width, player.height, time, 1);
      // The magnet's pull and the shield show as rings on the lantern itself.
      if (state.magnet > 0) {
        ctx.strokeStyle = 'rgba(255, 217, 77, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(player.x + player.width / 2, player.y + player.height / 2, STAR.magnetRadius * 0.42, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (state.shield > 0) {
        ctx.strokeStyle = 'rgba(122, 224, 195, 0.9)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(player.x + player.width / 2, player.y + player.height / 2, 62, 0, Math.PI * 2);
        ctx.stroke();
      }
      drawParticles(state);
      drawPopups(state);
      drawBanner(state);
      drawHud(state, best);
      if (screen === SCREEN_TITLE) drawTitle(state, best);
      else if (screen === SCREEN_PAUSED) drawPaused();
      else if (screen === SCREEN_OVER) drawOver(state, best);
      ctx.restore();
      if (state.flash > 0) {
        ctx.fillStyle = `rgba(255, 60, 80, ${state.flash * 0.35})`;
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      }
    },
  };
}
