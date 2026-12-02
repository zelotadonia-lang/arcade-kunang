// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the falling pattern. ?shot=cover|play|title|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { BEST_KEY, LIVES, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_HIT, EVENT_OVER, EVENT_SHIELD, EVENT_SHIELD_BREAK, EVENT_STAR, EVENT_SWARM, EVENT_WAVE, EVENT_WIND } from './world.js';
import { createAudio } from './audio.js';
import { ACTION_CONFIRM, ACTION_DASH, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  // Exposed for the headless shot check, like the live handle in runGame().
  window.__kunang = {
    get state() { return world.state; },
    get screen() { return scene.screen; },
    start() {},
  };
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce(`Bermain. ${LIVES} lampion. Tangkap kunang, hindari kelelawar.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    audio.over();
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(`Game over. Skor ${world.state.score}. Ronde ${world.state.wave}. ${world.state.lastCause}`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Suara mati.' : 'Suara hidup.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_RESTART && screen === SCREEN_OVER) startGame();
    else if (actions & ACTION_RESTART && screen === SCREEN_PLAY) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Lanjut bermain.');
    }
    return actions;
  }

  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    const actions = handleActions();
    if (screen === SCREEN_PLAY) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const beforeCatches = world.state.catches;
        const beforeScore = world.state.score;
        const events = world.step(
          STEP,
          input.steer(),
          input.mouseX(),
          Boolean(actions & ACTION_DASH),
        );
        if (world.state.catches > beforeCatches) {
          if (world.state.score - beforeScore >= 50) audio.gold();
          else audio.catch(world.state.streak);
        }
        if (events & EVENT_HIT) {
          audio.bat();
          announce(`${world.state.lastCause} Sisa ${world.state.lives} lampion.`);
        }
        if (events & EVENT_SHIELD_BREAK) {
          audio.shieldBreak();
          announce('Perisai pelita menahan kelelawar!');
        }
        if (events & EVENT_STAR) {
          audio.star();
          announce('Bintang Pasar! Magnet 6 detik.');
        }
        if (events & EVENT_SHIELD) {
          audio.shield();
          announce('Pelita! Perisai menahan satu kelelawar.');
        }
        if (events & EVENT_WIND) {
          audio.wind();
          announce('Angin pasar bertiup!');
        }
        if (events & EVENT_SWARM) {
          announce(`Ronde ${world.state.wave}. Kawanan kelelawar!`);
        }
        if (events & EVENT_WAVE) {
          audio.wave();
          announce(`Ronde ${world.state.wave}. Makin cepat!`);
        }
        if (events & EVENT_OVER) {
          endGame();
          break;
        }
      }
      audio.update(elapsed, true);
    }
    renderer.draw(world.state, screen, best);
    requestAnimationFrame(frame);
  }

  // Exposed for the headless play test: the live state, the screen, and a restart.
  window.__kunang = {
    get state() { return world.state; },
    get screen() { return screen; },
    start: startGame,
  };

  announce('KUNANG, Lampion Pasar Malam. Tekan Enter untuk mulai.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
