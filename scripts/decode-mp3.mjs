// Decodes an MP3 to raw stereo float32 PCM at 22.05 kHz using the browser's own decoder (no ffmpeg needed).
// Run: node scripts/decode-mp3.mjs <in.mp3> <out.f32>   then open http://localhost:8731/ in any browser; it writes <out.f32> and exits.
import http from 'node:http';
import { readFileSync, writeFileSync } from 'node:fs';
const [, , mp3, outRaw] = process.argv;
const page = `<!doctype html><title>decode</title><script>
(async () => {
  const buf = await fetch('/src.mp3').then(r => r.arrayBuffer());
  const ctx = new OfflineAudioContext(2, 1, 22050);
  const a = await ctx.decodeAudioData(buf);
  const n = a.length, out = new Float32Array(n * 2);
  out.set(a.getChannelData(0), 0); out.set(a.numberOfChannels > 1 ? a.getChannelData(1) : a.getChannelData(0), n);
  await fetch('/pcm?rate=' + a.sampleRate + '&n=' + n, { method: 'POST', body: out.buffer });
  document.title = 'done ' + a.sampleRate + ' ' + n;
})().catch(e => document.title = 'error ' + e);
</script>`;
http.createServer((req, res) => {
  if (req.url === '/') { res.setHeader('content-type', 'text/html'); return res.end(page); }
  if (req.url === '/src.mp3') { res.setHeader('content-type', 'audio/mpeg'); return res.end(readFileSync(mp3)); }
  if (req.url.startsWith('/pcm')) {
    const chunks = []; req.on('data', (c) => chunks.push(c));
    req.on('end', () => { writeFileSync(outRaw, Buffer.concat(chunks)); writeFileSync(outRaw + '.json', JSON.stringify(Object.fromEntries(new URL(req.url, 'http://x').searchParams))); res.end('ok'); console.log('saved', outRaw); process.exit(0); });
    return;
  }
  res.statusCode = 404; res.end();
}).listen(8731, () => console.log('listening 8731'));
