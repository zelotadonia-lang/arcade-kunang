// All sound is synthesised with WebAudio: no audio files, no network. The context is
// created on the first user gesture, so the title screen stays silent until played.
const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let musicTimer = 0;
  let musicStep = 0;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return true;
    }
    try {
      const AudioCtx = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioCtx) return false;
      ctx = new AudioCtx();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, freq) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted() {
      return muted;
    },
    /** A catch blip that climbs a semitone with the streak, so streaks sound better. */
    catch(streak) {
      if (!ensure()) return;
      const step = Math.min(streak, 12);
      tone(620 * Math.pow(1.059463, step), 0.12, 'sine', 0.22, 940 * Math.pow(1.059463, step));
    },
    gold() {
      if (!ensure()) return;
      tone(1046.5, 0.14, 'sine', 0.2);
      window.setTimeout(() => tone(1567.98, 0.22, 'sine', 0.18), 70);
    },
    bat() {
      if (!ensure()) return;
      tone(130, 0.28, 'sawtooth', 0.3, 55);
      noise(0.18, 0.25, 700);
    },
    /** A rising arpeggio when the market star is caught. */
    star() {
      if (!ensure()) return;
      [1046.5, 1318.5, 1567.98, 2093].forEach((f, i) => window.setTimeout(() => tone(f, 0.18, 'sine', 0.18), i * 60));
    },
    /** A soft chime when the pelita hangs its shield on the lantern. */
    shield() {
      if (!ensure()) return;
      tone(880, 0.2, 'triangle', 0.18);
      window.setTimeout(() => tone(1174.66, 0.3, 'triangle', 0.16), 90);
    },
    /** A dull thud when the shield takes a bat instead of a life. */
    shieldBreak() {
      if (!ensure()) return;
      tone(220, 0.2, 'square', 0.16, 110);
      noise(0.14, 0.2, 1200);
    },
    /** A soft whoosh when the market wind starts blowing. */
    wind() {
      if (!ensure()) return;
      noise(0.7, 0.07, 900);
    },
    dash() {
      if (!ensure()) return;
      noise(0.12, 0.12, 2400);
    },
    wave() {
      if (!ensure()) return;
      [523.25, 659.25, 783.99].forEach((f, i) => window.setTimeout(() => tone(f, 0.16, 'triangle', 0.2), i * 90));
    },
    over() {
      if (!ensure()) return;
      [392, 329.63, 261.63, 196].forEach((f, i) => window.setTimeout(() => tone(f, 0.3, 'triangle', 0.22), i * 160));
    },
    /** A quiet pentatonic pluck every half bar while playing; called with frame time. */
    update(dt, playing) {
      if (!ctx || muted || !playing) return;
      musicTimer += dt;
      if (musicTimer < 0.42) return;
      musicTimer = 0;
      musicStep += 1;
      if (musicStep % 4 === 0) return; // leave air between phrases
      const note = PENTATONIC[(musicStep * 7 + 2) % PENTATONIC.length];
      tone(note / 2, 0.5, 'sine', 0.05);
    },
  };
}
