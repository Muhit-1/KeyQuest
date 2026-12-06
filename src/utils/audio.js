/**
 * KeyQuest sound engine: everything is synthesised with Web Audio, so there are
 * no audio files to load.
 *
 * - ONE shared AudioContext, created on the first user gesture (browsers block
 *   it before that) and reused for the whole session.
 * - Every voice has a short attack and an exponential release, so nothing clicks.
 * - Voices go through a master bus: gentle compressor + a touch of room reverb.
 * - Key presses sound like a soft mechanical keyboard; wins and losses are
 *   small chords instead of raw beeps.
 */
import { readString, writeString } from './storage';

const MUTE_KEY = 'keyquest_muted';

// C major pentatonic across two octaves: any sequence of notes sounds pleasant
const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
const semitones = (n) => 2 ** (n / 12);

let ctx = null;
let master = null;
let reverbSend = null;
let muted = readString(MUTE_KEY, '0') === '1';
const muteListeners = new Set();

export const isMuted = () => muted;

export const onMuteChange = (fn) => {
  muteListeners.add(fn);
  return () => muteListeners.delete(fn);
};

export const setMuted = (value) => {
  muted = Boolean(value);
  writeString(MUTE_KEY, muted ? '1' : '0');
  if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.8, ctx.currentTime, 0.03);
  muteListeners.forEach((fn) => fn(muted));
};

const buildReverb = (audio) => {
  const length = Math.floor(audio.sampleRate * 1.1);
  const impulse = audio.createBuffer(2, length, audio.sampleRate);
  for (let c = 0; c < 2; c += 1) {
    const data = impulse.getChannelData(c);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2.6;
  }
  const convolver = audio.createConvolver();
  convolver.buffer = impulse;
  return convolver;
};

const ensure = () => {
  if (ctx) return ctx;
  const AudioCtx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AudioCtx) return null;
  try {
    ctx = new AudioCtx();
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.ratio.value = 4;
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.8;
    master.connect(compressor);
    compressor.connect(ctx.destination);

    const reverb = buildReverb(ctx);
    const wet = ctx.createGain();
    wet.gain.value = 0.22;
    reverbSend = ctx.createGain();
    reverbSend.connect(reverb);
    reverb.connect(wet);
    wet.connect(master);
  } catch {
    ctx = null;
  }
  return ctx;
};

/** Call from any user gesture. Safe to call repeatedly. */
export const unlockAudio = () => {
  const audio = ensure();
  if (audio && audio.state === 'suspended') audio.resume().catch(() => {});
};

const ready = () => {
  if (muted) return null;
  const audio = ensure();
  if (!audio) return null;
  if (audio.state === 'suspended') audio.resume().catch(() => {});
  return audio;
};

/** One shaped oscillator. `at` is seconds from now. */
const tone = (audio, {
  freq, to = null, type = 'sine', at = 0, dur = 0.2, gain = 0.2,
  attack = 0.004, lowpass = 0, reverb = 0, detune = 0
}) => {
  const t0 = audio.currentTime + at;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  osc.detune.value = detune;

  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

  let tail = osc;
  if (lowpass) {
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    osc.connect(filter);
    tail = filter;
  }
  tail.connect(amp);
  amp.connect(master);
  if (reverb > 0 && reverbSend) {
    const send = audio.createGain();
    send.gain.value = reverb;
    amp.connect(send);
    send.connect(reverbSend);
  }
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
};

/** A bell: a sine plus two quiet, faster-decaying overtones. */
const bell = (audio, freq, at, gain = 0.16, dur = 0.7, reverb = 0.6) => {
  tone(audio, { freq, at, dur, gain, reverb });
  tone(audio, { freq: freq * 2.01, at, dur: dur * 0.5, gain: gain * 0.35, reverb });
  tone(audio, { freq: freq * 3.99, at, dur: dur * 0.25, gain: gain * 0.15, reverb });
};

/** A burst of filtered noise: the "tick" body of a keystroke. */
const noise = (audio, { at = 0, dur = 0.03, gain = 0.12, freq = 2600, q = 0.8 }) => {
  const t0 = audio.currentTime + at;
  const frames = Math.max(1, Math.floor(audio.sampleRate * dur));
  const buffer = audio.createBuffer(1, frames, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const src = audio.createBufferSource();
  src.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const amp = audio.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter);
  filter.connect(amp);
  amp.connect(master);
  src.start(t0);
};

const jitter = (amount) => 1 + (Math.random() * 2 - 1) * amount;

export const sounds = {
  /** Correct key: soft mechanical click + a very quiet pentatonic note that climbs along the word. */
  key(progress = 0, streak = 0) {
    const a = ready();
    if (!a) return;
    noise(a, { dur: 0.026, gain: 0.1, freq: 2800 * jitter(0.12), q: 0.9 });
    tone(a, { freq: 190 * jitter(0.06), to: 95, type: 'sine', dur: 0.06, gain: 0.16 });
    const note = SCALE[progress % SCALE.length] * semitones(Math.min(streak, 6));
    tone(a, { freq: note, type: 'triangle', dur: 0.11, gain: 0.03, lowpass: 3200, reverb: 0.3 });
  },

  backspace() {
    const a = ready();
    if (!a) return;
    noise(a, { dur: 0.022, gain: 0.07, freq: 1500, q: 0.7 });
    tone(a, { freq: 140, to: 80, dur: 0.05, gain: 0.1 });
  },

  /** Wrong key: a muted, low thud, not a harsh buzz. */
  miss() {
    const a = ready();
    if (!a) return;
    tone(a, { freq: 150, to: 62, type: 'square', dur: 0.16, gain: 0.09, lowpass: 520 });
    noise(a, { dur: 0.05, gain: 0.07, freq: 400, q: 0.6 });
  },

  /** Word finished: two bright bell notes, transposed up by the combo. */
  word(mult = 1) {
    const a = ready();
    if (!a) return;
    const lift = semitones((mult - 1) * 2);
    bell(a, 659.25 * lift, 0, 0.12, 0.5);
    // A passage has dozens of words: only a running combo earns the second note
    if (mult > 1) bell(a, 987.77 * lift, 0.07, 0.11, 0.6);
  },

  /** Combo level up: a quick sparkle arpeggio. */
  combo(mult = 2) {
    const a = ready();
    if (!a) return;
    const base = 783.99 * semitones((mult - 2) * 2);
    [0, 4, 7, 12].forEach((step, i) => bell(a, base * semitones(step), 0.09 + i * 0.05, 0.08, 0.5));
  },

  riddleOpen() {
    const a = ready();
    if (!a) return;
    noise(a, { dur: 0.35, gain: 0.05, freq: 900, q: 0.4 });
    bell(a, 440, 0.05, 0.1, 0.8);
    bell(a, 659.25, 0.17, 0.1, 0.9);
  },

  riddleCorrect(quick = false) {
    const a = ready();
    if (!a) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(a, f, i * 0.075, 0.14, 0.9));
    if (quick) bell(a, 1567.98, 0.34, 0.1, 0.9);
  },

  riddleWrong() {
    const a = ready();
    if (!a) return;
    tone(a, { freq: 392, type: 'triangle', dur: 0.32, gain: 0.14, lowpass: 1400, reverb: 0.3 });
    tone(a, { freq: 311.13, type: 'triangle', at: 0.16, dur: 0.5, gain: 0.14, lowpass: 1100, reverb: 0.3 });
  },

  roundStart() {
    const a = ready();
    if (!a) return;
    noise(a, { dur: 0.25, gain: 0.045, freq: 1800, q: 0.5 });
    bell(a, 783.99, 0.04, 0.09, 0.5);
  },

  /** Last ten seconds: a soft woodblock tick that gets higher as time runs out. */
  tick(secondsLeft = 10) {
    const a = ready();
    if (!a) return;
    const urgent = secondsLeft <= 3;
    tone(a, { freq: urgent ? 1500 : 1050, type: 'sine', dur: 0.05, gain: urgent ? 0.14 : 0.09 });
    noise(a, { dur: 0.015, gain: 0.05, freq: 3200, q: 1 });
  },

  pause() {
    const a = ready();
    if (!a) return;
    tone(a, { freq: 520, to: 360, dur: 0.14, gain: 0.08, lowpass: 2000 });
  },

  resume() {
    const a = ready();
    if (!a) return;
    tone(a, { freq: 360, to: 560, dur: 0.14, gain: 0.08, lowpass: 2000 });
  },

  over(newBest = false) {
    const a = ready();
    if (!a) return;
    if (newBest) {
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => bell(a, f, i * 0.09, 0.13, 1.1));
      bell(a, 1568, 0.5, 0.1, 1.4);
      return;
    }
    [523.25, 440, 349.23, 261.63].forEach((f, i) => bell(a, f, i * 0.16, 0.12, 0.9));
  },

  click() {
    const a = ready();
    if (!a) return;
    noise(a, { dur: 0.018, gain: 0.06, freq: 2200, q: 0.9 });
    tone(a, { freq: 320, to: 200, dur: 0.04, gain: 0.07 });
  }
};
