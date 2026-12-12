// Synthesised sound for Saltmarsh Bells: no audio files, just WebAudio.
// Bells ring a pentatonic ladder, mire sucks, the gate answers in a chord.

let ctx = null;
let muted = false;

export function toggleMute() {
  muted = !muted;
  return muted;
}

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, length, type, gainPeak, slideTo) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime + start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + start + length);
  gain.gain.setValueAtTime(0.0001, ac.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, ac.currentTime + start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + length);
  osc.connect(gain).connect(ac.destination);
  osc.start(ac.currentTime + start);
  osc.stop(ac.currentTime + start + length + 0.05);
}

const BELL_LADDER = [523.25, 587.33, 659.25, 783.99, 880.0];

export function ringBell(index) {
  const base = BELL_LADDER[Math.min(index, BELL_LADDER.length - 1)];
  tone(base, 0, 1.6, 'sine', 0.22);
  tone(base * 2.76, 0, 0.7, 'sine', 0.07);
  tone(base * 5.4, 0, 0.3, 'sine', 0.03);
}

export function gateOpens() {
  for (const [i, freq] of [392, 523.25, 659.25, 783.99].entries()) {
    tone(freq, i * 0.14, 1.8, 'triangle', 0.16);
  }
}

export function mireSuck() {
  tone(160, 0, 0.45, 'sawtooth', 0.05, 55);
}

export function cacheClink() {
  tone(1318.5, 0, 0.25, 'triangle', 0.12);
  tone(1760, 0.08, 0.35, 'triangle', 0.1);
}

export function bumpWall() {
  tone(90, 0, 0.09, 'square', 0.035, 60);
}

export function chalkTap() {
  tone(740, 0, 0.07, 'triangle', 0.06, 520);
}

export function levelFanfare() {
  for (const [i, freq] of [523.25, 659.25, 783.99, 1046.5].entries()) {
    tone(freq, i * 0.16, 1.4, 'triangle', 0.15);
  }
}
