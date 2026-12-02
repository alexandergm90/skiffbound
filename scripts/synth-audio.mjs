// Synthesizes the newer sound effects (mono) as 16-bit 22.05 kHz WAV files.
// Run: node scripts/synth-audio.mjs   (writes into assets/audio/)
// Everything is generated from a fixed seed, so reruns produce identical files.
import { mkdirSync, writeFileSync } from 'node:fs';

const rate = 22050;
const out = new URL('../assets/audio/', import.meta.url);
mkdirSync(out, { recursive: true });

let seed = 0x5eed;
const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const noise = () => rand() * 2 - 1;

/** Writes mono (one Float32Array) or stereo ([left, right]) samples, scaled down only if they would clip. */
function wav(name, samples) {
  const chans = Array.isArray(samples) ? samples : [samples], n = chans[0].length, ch = chans.length;
  let peak = 0;
  for (const c of chans) for (const s of c) peak = Math.max(peak, Math.abs(s));
  const gain = peak > 0.98 ? 0.98 / peak : 1;
  const data = Buffer.alloc(n * ch * 2);
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++)
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, chans[c][i] * gain)) * 32767), (i * ch + c) * 2);
  const head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVE', 8);
  head.write('fmt ', 12); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(ch, 22);
  head.writeUInt32LE(rate, 24); head.writeUInt32LE(rate * 2 * ch, 28); head.writeUInt16LE(2 * ch, 32); head.writeUInt16LE(16, 34);
  head.write('data', 36); head.writeUInt32LE(data.length, 40);
  writeFileSync(new URL(name, out), Buffer.concat([head, data]));
  console.log(name, (n / rate).toFixed(2) + ' s', ch === 2 ? 'stereo' : 'mono');
}
const buffer = (seconds) => new Float32Array(Math.round(seconds * rate));
/** One-pole low-pass state, for brown-ish surf noise. */
const lowpass = (cut) => { const a = Math.exp(-2 * Math.PI * cut / rate); let y = 0; return (x) => (y = (1 - a) * x + a * y); };
const env = (t, attack, decay) => t < attack ? t / attack : Math.exp(-(t - attack) / decay);

// The sea and harbor ambience loops are real recordings, cut by scripts/make-ambience.mjs (see assets/audio/CREDITS.md).


// Fanfare: a bright rising arpeggio for builds, upgrades and milestones.
{
  const buf = buffer(1.5);
  [523.25, 659.25, 783.99, 1046.5].forEach((f, j) => {
    const start = j * 0.11;
    for (let i = 0; i < (1.5 - start) * rate; i++) {
      const t = i / rate, k = Math.round(start * rate) + i;
      const e = env(t, 0.008, j === 3 ? 0.55 : 0.25);
      buf[k] += 0.3 * e * (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t) + 0.12 * Math.sin(6 * Math.PI * f * t));
    }
  });
  wav('fanfare.wav', buf);
}
// Escape: a soft falling "plop" and a slack-line whirr when a fish gets away.
{
  const buf = buffer(0.7), low = lowpass(900);
  let phase = 0;
  for (let i = 0; i < buf.length; i++) {
    const t = i / rate;
    phase += 2 * Math.PI * (420 * Math.exp(-t * 3.2) + 110) / rate;
    buf[i] = 0.55 * Math.sin(phase) * env(t, 0.005, 0.12) + 0.25 * low(noise()) * env(t, 0.05, 0.25);
  }
  wav('escape.wav', buf);
}
// Creak: a short strained-rod groan as a tension warning.
{
  const buf = buffer(0.45), band = lowpass(1100), base = lowpass(300);
  for (let i = 0; i < buf.length; i++) {
    const t = i / rate;
    // Stick-slip: bursts of filtered noise at a wobbling rate.
    const rateHz = 38 + 14 * Math.sin(t * 9);
    const tick = Math.max(0, Math.sin(2 * Math.PI * rateHz * t)) ** 8;
    const grit = band(noise()) - base(noise());
    buf[i] = 0.8 * grit * tick * Math.sin(Math.PI * t / 0.45);
  }
  wav('creak.wav', buf);
}
// Splash: a fish lifted out of the water.
{
  const buf = buffer(0.6), low = lowpass(2400), lower = lowpass(500);
  for (let i = 0; i < buf.length; i++) {
    const t = i / rate;
    buf[i] = (low(noise()) - lower(noise()) * 0.5) * 1.6 * env(t, 0.01, 0.13) + 0.3 * Math.sin(2 * Math.PI * (180 - 90 * t) * t) * env(t, 0.004, 0.08);
  }
  wav('splash.wav', buf);
}
// Tap: a dry wooden tick for menu buttons.
{
  const buf = buffer(0.08);
  for (let i = 0; i < buf.length; i++) {
    const t = i / rate;
    buf[i] = 0.6 * env(t, 0.001, 0.012) * (Math.sin(2 * Math.PI * 1650 * t) + 0.5 * Math.sin(2 * Math.PI * 2900 * t) + 0.3 * noise());
  }
  wav('tap.wav', buf);
}
