// Cuts the sea and harbor ambience loops from a CC0 field recording (see assets/audio/CREDITS.md).
// 1. Download https://cdn.freesound.org/previews/463/463250_7482766-hq.mp3 (Freesound #463250, CC0).
// 2. node scripts/decode-mp3.mjs 463250-hq.mp3 463250.f32   (and open http://localhost:8731/ in a browser)
// 3. node scripts/make-ambience.mjs 463250.f32               (writes assets/audio/sea.wav and harbor.wav)
// Each loop runs from one lull between waves to another, with a 2 s equal-power crossfade straddling the seam.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const src = process.argv[2], outDir = fileURLToPath(new URL('../assets/audio', import.meta.url));
const raw = readFileSync(src); const f = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
const rate = 22050, n = f.length / 2, chans = [f.subarray(0, n), f.subarray(n)];
// Quietest 0.5 s window near a rough time: the lull between two waves.
const lull = (t) => {
  let best = t, bestE = Infinity;
  for (let c = t - 1.5; c <= t + 1.5; c += 0.05) {
    let e = 0; const a = Math.round((c - 0.25) * rate);
    for (let i = a; i < a + rate / 2; i++) e += chans[0][i] ** 2 + chans[1][i] ** 2;
    if (e < bestE) { bestE = e; best = c; }
  }
  return best;
};
function loop(name, from, to, { cut = 0, rms = 0.11, fade = 2 } = {}) {
  const a = lull(from), b = lull(to), F = Math.round(fade * rate);
  // Start half a fade before the first lull, so the crossfade straddles a quiet moment at both ends.
  const s0 = Math.round(a * rate) - F / 2, len = Math.round((b - a) * rate);
  const out = chans.map((ch) => {
    // DC blocker, plus an optional gentle two-pole low-pass (the sheltered harbor hears the surf from farther off).
    const seg = new Float32Array(len + F); let x1 = 0, y1 = 0, l1 = 0, l2 = 0;
    const k = cut ? 1 - Math.exp(-2 * Math.PI * cut / rate) : 1;
    for (let i = 0; i < len + F; i++) {
      const x = ch[s0 + i]; const y = x - x1 + 0.9985 * y1; x1 = x; y1 = y;
      l1 += k * (y - l1); l2 += k * (l1 - l2); seg[i] = cut ? l2 : y;
    }
    const o = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const w = i < F ? i / F : 1;
      o[i] = seg[i] * (i < F ? Math.sin(w * Math.PI / 2) : 1) + (i < F ? seg[len + i] * Math.cos(w * Math.PI / 2) : 0);
    }
    return o;
  });
  let sum = 0; for (const c of out) for (const v of c) sum += v * v;
  const g = rms / Math.sqrt(sum / (2 * len));
  let peak = 0; for (const c of out) for (const v of c) peak = Math.max(peak, Math.abs(v * g));
  const gain = peak > 0.95 ? g * 0.95 / peak : g;
  const data = Buffer.alloc(len * 4);
  for (let i = 0; i < len; i++) for (let c = 0; c < 2; c++) data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, out[c][i] * gain)) * 32767), (i * 2 + c) * 2);
  const head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVE', 8);
  head.write('fmt ', 12); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22);
  head.writeUInt32LE(rate, 24); head.writeUInt32LE(rate * 4, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34);
  head.write('data', 36); head.writeUInt32LE(data.length, 40);
  writeFileSync(outDir + '/' + name, Buffer.concat([head, data]));
  // Seam check: jump between the last and first sample vs. typical sample-to-sample change.
  let d = 0; for (let i = 1; i < len; i++) d += Math.abs(out[0][i] - out[0][i - 1]);
  console.log(name, `${a.toFixed(2)}–${b.toFixed(2)} s`, (len / rate).toFixed(1) + ' s', 'peak', peak.toFixed(2),
    'seam', (Math.abs(out[0][0] - out[0][len - 1]) / (d / len)).toFixed(2) + '× avg step');
}
loop('sea.wav', 164, 215);
loop('harbor.wav', 255, 290, { cut: 2200, rms: 0.085 });
