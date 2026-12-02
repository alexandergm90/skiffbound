// Placeholder catch art for the Kelp Reach species, drawn as SVG and rendered to PNG.
// Run: node scripts/draw-kelp-fish.mjs   (writes assets/catches/{wrasse,pollack,cod,halibut}.png)
// Replace these with painted art when it is ready; keep the file names, the head facing left and a transparent background.
import sharp from 'sharp';

const speckle = (seed, n, x0, x1, y0, y1, r, fill, opacity) => {
  let s = seed;
  const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  return Array.from({ length: n }, () =>
    `<circle cx="${(x0 + rnd() * (x1 - x0)).toFixed(1)}" cy="${(y0 + rnd() * (y1 - y0)).toFixed(1)}" r="${(r * (0.5 + rnd())).toFixed(1)}" fill="${fill}" opacity="${opacity}"/>`).join('');
};
const eye = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f3e2a8" stroke="#3b2a16" stroke-width="1.5"/><circle cx="${x - 0.8}" cy="${y}" r="${r * 0.55}" fill="#1b140c"/><circle cx="${x - 2}" cy="${y - 1.6}" r="${r * 0.18}" fill="#fff"/>`;
const fin = (d, fill, stroke) => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="1.2"/>`;

const fishes = {
  wrasse: {
    w: 384, h: 170,
    body: 'M18 92 C22 62 60 40 120 36 C190 30 262 44 312 70 L352 52 C360 76 362 108 354 130 L312 112 C262 136 190 146 120 142 C62 138 24 120 18 92 Z',
    colors: ['#5d7a3c', '#8a9a4a', '#d8c27a'],
    extras: `
      ${fin('M96 40 C140 18 230 20 300 52 L292 64 C236 44 160 40 100 48 Z', '#6c8a3e', '#3e5220')}
      ${fin('M180 136 C220 156 268 150 296 116 L280 112 C254 132 216 138 186 128 Z', '#7f8f40', '#3e5220')}
      ${fin('M120 98 C138 112 150 130 136 146 C124 132 114 116 120 98 Z', '#9aa257', '#4e5a24')}
      ${speckle(7, 70, 50, 300, 50, 130, 4, '#f0e6b8', 0.55)}
      ${speckle(11, 40, 60, 300, 60, 120, 5, '#3f5a22', 0.35)}
      <path d="M18 92 C14 86 16 78 24 78 C30 84 30 96 24 104 C18 104 16 98 18 92 Z" fill="#b8865a"/>
      ${eye(56, 72, 7)}`,
  },
  pollack: {
    w: 384, h: 140,
    body: 'M12 76 C24 52 70 36 140 34 C210 32 280 46 318 66 L356 40 C362 64 362 90 356 112 L318 88 C280 108 210 118 140 116 C70 114 24 100 12 76 Z',
    colors: ['#4f5b3a', '#9a8a4c', '#efe2b0'],
    extras: `
      ${fin('M110 38 C122 18 146 16 160 34 Z', '#5e6640', '#33391f')}
      ${fin('M168 34 C186 14 222 14 240 38 Z', '#5e6640', '#33391f')}
      ${fin('M248 42 C262 26 290 30 300 54 Z', '#5e6640', '#33391f')}
      ${fin('M150 114 C176 132 220 132 246 110 Z', '#8a7f48', '#4a4220')}
      ${fin('M252 106 C268 122 290 118 302 96 Z', '#8a7f48', '#4a4220')}
      <path d="M40 66 C90 46 120 80 170 66 C220 52 260 70 318 74" fill="none" stroke="#2c3218" stroke-width="2.5" opacity="0.7"/>
      <path d="M12 76 L4 80 L14 84 Z" fill="#4f5b3a"/>
      ${eye(42, 62, 7)}`,
  },
  cod: {
    w: 384, h: 160,
    body: 'M14 86 C20 54 64 34 140 30 C214 26 286 44 322 70 L360 48 C366 76 366 104 360 128 L322 108 C286 130 214 142 140 140 C64 136 20 118 14 86 Z',
    colors: ['#6a6038', '#a99a62', '#f2ead0'],
    extras: `
      ${fin('M96 34 C110 12 142 10 156 30 Z', '#6e6640', '#3a341c')}
      ${fin('M164 30 C182 8 222 8 240 32 Z', '#6e6640', '#3a341c')}
      ${fin('M248 38 C266 20 296 26 306 54 Z', '#6e6640', '#3a341c')}
      ${fin('M150 138 C174 156 214 156 238 134 Z', '#9a8c58', '#4a4220')}
      ${fin('M246 130 C264 146 290 142 302 118 Z', '#9a8c58', '#4a4220')}
      ${speckle(23, 120, 40, 320, 40, 110, 3.2, '#4d4423', 0.55)}
      <path d="M44 74 C120 60 220 66 322 88" fill="none" stroke="#f6eed6" stroke-width="3" opacity="0.85"/>
      <path d="M30 108 C32 118 30 126 26 132" fill="none" stroke="#5a4f2a" stroke-width="2.4" stroke-linecap="round"/>
      ${eye(48, 66, 7.5)}`,
  },
  halibut: {
    w: 384, h: 210,
    body: 'M26 104 C40 52 120 18 200 22 C262 26 300 64 318 90 L360 58 C372 90 372 120 360 150 L318 118 C300 146 262 184 200 188 C120 192 40 158 26 104 Z',
    colors: ['#4a4a2e', '#7a6e46', '#a89a66'],
    extras: `
      <path d="M44 84 C90 34 200 10 310 82" fill="none" stroke="#6b5f3a" stroke-width="10" opacity="0.6"/>
      <path d="M44 124 C90 174 200 198 310 126" fill="none" stroke="#6b5f3a" stroke-width="10" opacity="0.6"/>
      <path d="M60 104 C90 82 130 96 170 100 C230 106 280 100 316 104" fill="none" stroke="#2c2a18" stroke-width="2.4" opacity="0.7"/>
      ${speckle(41, 60, 60, 300, 50, 160, 6, '#34341e', 0.35)}
      ${speckle(43, 30, 60, 300, 50, 160, 4, '#c4b88a', 0.35)}
      ${eye(60, 84, 7)}${eye(72, 70, 6)}`,
  },
};

for (const [id, f] of Object.entries(fishes)) {
  const [back, flank, belly] = f.colors;
  // Fins sit behind the body; markings and eyes are clipped to it.
  const parts = f.extras.match(new RegExp('<(path|circle)[^>]*/>', 'g')) ?? [];
  const fins = parts.filter((p) => p.includes('stroke-width="1.2"')).join('');
  const marks = parts.filter((p) => !p.includes('stroke-width="1.2"')).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${f.w}" height="${f.h}" viewBox="0 0 ${f.w} ${f.h}">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${back}"/><stop offset="0.55" stop-color="${flank}"/><stop offset="1" stop-color="${belly}"/>
      </linearGradient>
      <clipPath id="c"><path d="${f.body}"/></clipPath>
    </defs>
    ${fins}
    <path d="${f.body}" fill="url(#g)" stroke="#2a2214" stroke-width="2"/>
    <g clip-path="url(#c)">${marks}</g>
    <path d="${f.body}" fill="none" stroke="#2a2214" stroke-width="2"/>
  </svg>`;
  await sharp(Buffer.from(svg)).png().toFile(new URL(`../assets/catches/${id}.png`, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
  console.log(id);
}
