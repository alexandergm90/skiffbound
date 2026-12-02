import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import { readFile, mkdir } from 'node:fs/promises';
import { lampRoute, landingCenter } from '../src/pilings.ts';
import { passageWidth, raceCenter, raceGate } from '../src/oyster.ts';
import { channelY, flatsMouth, permitPool } from '../src/flats.ts';
import { banks, pieces, seaEnds, estuaryGate } from '../src/bay.ts';
import { terrainBounds as map } from '../src/terrainBounds.ts';

const dir = new URL('../assets/bay/', import.meta.url);
const output = new URL('baked/', dir);
await mkdir(output, { recursive: true });
const assets = {
  land: 'sand.jpg',
  water: 'water.jpg',
  pier: 'pier.png',
  flag: 'flag-rock.png',
  sand: 'sandbar.png',
  rocks: 'rocks.png',
  hull: 'hull.png',
  fisher: 'fisher.png',
  cooler: '../cooler.png',
};
const defs = [],
  sizes = {};
for (const [id, name] of Object.entries(assets)) {
  const bytes = await readFile(new URL(name, dir));
  const { width, height } = await sharp(bytes).metadata();
  sizes[id] = { width, height };
  const mime = name.endsWith('.jpg') ? 'jpeg' : 'png';
  defs.push(
    '<image id="' +
      id +
      '" width="' +
      width +
      '" height="' +
      height +
      '" xlink:href="data:image/' +
      mime +
      ';base64,' +
      bytes.toString('base64') +
      '"/>',
  );
}
function tile(id, x, y, w, h, contain = false) {
  const orig = sizes[id];
  let sx = w / orig.width,
    sy = h / orig.height;
  if (contain) {
    sx = sy = Math.min(sx, sy);
    x += (w - orig.width * sx) / 2;
    y += (h - orig.height * sy) / 2;
  }
  return (
    '<use xlink:href="#' +
    id +
    '" transform="translate(' +
    x +
    ' ' +
    y +
    ') scale(' +
    sx +
    ' ' +
    sy +
    ')"/>'
  );
}
const shore = [[], []];
for (let y = seaEnds.north; y <= seaEnds.south; y += 5) {
  const b = banks(y);
  shore[0].push(b.left.toFixed(1) + ' ' + y);
  shore[1].push(b.right.toFixed(1) + ' ' + y);
}
const northTip = banks(seaEnds.north);
const outline = 'M' + shore[0].concat(shore[1].reverse()).join(' L') +
  ` Q${northTip.right - 15} ${seaEnds.north - 64} ${(northTip.left + northTip.right) / 2} ${seaEnds.north - 52}` +
  ` Q${northTip.left + 14} ${seaEnds.north - 48} ${shore[0][0]} Z`;
defs.push(
  '<path id="coast" d="' +
    outline +
    '"/><clipPath id="sea"><use xlink:href="#coast"/></clipPath>',
);
function tiles(id) {
  let result = '';
  for (const x of [-470, 0, 470])
    for (let y = -2285; y < map.top + map.stripHeight * map.strips; y += 470)
      result += tile(id, x, y, 471, 471);
  return result;
}
defs.push('<linearGradient id="marshland" x2="0" y1="2100" y2="2200" gradientUnits="userSpaceOnUse"><stop stop-color="#829655" stop-opacity="0"/><stop offset="1" stop-color="#829655" stop-opacity=".6"/></linearGradient>',
  '<linearGradient id="marshwater" x2="0" y1="2130" y2="2230" gradientUnits="userSpaceOnUse"><stop stop-color="#487d58" stop-opacity="0"/><stop offset="1" stop-color="#487d58" stop-opacity=".45"/></linearGradient>');
let terrain =
  '<rect x="-800" y="-900" width="2300" height="3900" fill="#e8c58d"/>' +
  tiles('land') +
  '<rect x="-470" y="2100" width="1550" height="1600" fill="url(#marshland)"/>' +
  '<g clip-path="url(#sea)"><use xlink:href="#coast" fill="#167a90"/>' +
  tiles('water') +
  '<rect x="0" y="2130" width="700" height="900" fill="url(#marshwater)"/>';
for (let w = 115; w >= 15; w -= 10) {
  terrain +=
    '<use xlink:href="#coast" fill="none" stroke="' +
    (w >= 75 ? '#5bc9bc' : '#b1e3c8') +
    '" stroke-width="' +
    w +
    '" opacity=".14"/>';
}
terrain +=
  '<use xlink:href="#coast" fill="none" stroke="#f8efd5" stroke-width="10" opacity=".9"/>';
for (let i = 0; i < 110; i++) {
  const y = 70 + ((i * 113) % 1930),
    b = banks(y),
    x = (i % 2 ? b.left : b.right) + (i % 2 ? 1 : -1) * (5 + ((i * 7) % 25));
  terrain +=
    '<path d="M' +
    x +
    ' ' +
    y +
    'q4 2 9 -1t6 -2" fill="none" stroke="#d5f3dd" stroke-width="1.6" opacity=".75"/>';
}
for (let i = 0; i < 57; i++) {
  const y = 90 + i * 37 + 11 * Math.sin(i * 2.7),
    b = banks(y),
    x = b.left + 38 + (b.right - b.left - 95) * ((i * 0.618034) % 1),
    w = 4 + (i % 4);
  terrain +=
    '<path d="M' +
    x +
    ' ' +
    y +
    'q' +
    w +
    ' 3 ' +
    2 * w +
    ' 0q' +
    w +
    ' 3 ' +
    2 * w +
    ' -1" fill="none" stroke="#d5f9ef" stroke-width="1.25" stroke-linecap="round" opacity=".75"/>';
}
terrain += '</g>';
// Deepen the water gradually across the two offshore passages.
defs.push('<linearGradient id="offshore" x1="0" y1="65" x2="0" y2="-480" gradientUnits="userSpaceOnUse"><stop stop-color="#164b6d" stop-opacity="0"/><stop offset=".25" stop-color="#164b6d" stop-opacity=".27"/><stop offset=".65" stop-color="#164b6d" stop-opacity=".27"/><stop offset="1" stop-color="#193e59" stop-opacity=".48"/></linearGradient>');
terrain += `<g clip-path="url(#sea)"><rect x="0" y="${seaEnds.north-80}" width="750" height="${145-seaEnds.north}" fill="url(#offshore)"/></g>`;
for (let i = 0; i < 22; i++) {
  const y = -845 + i * 39 + 21 * Math.sin(i * 1.8), bank = banks(y);
  const size = 32 + 54 * (0.5 + 0.5 * Math.cos(i * 2.3));
  const x = Math.sin(i * 2) < 0 ? bank.left - size * .65 : bank.right - size * .28;
  terrain += tile('rocks', x, y, size, size * .75, true);
}
terrain += '<g clip-path="url(#sea)"><path d="M120 -1005 Q210 -953 298 -1025 T565 -1090" fill="none" stroke="#164358" stroke-width="50" opacity=".32"/>';
for (let i = 0; i < 4; i++) {
  const y = -1000 + i * 8;
  terrain += `<path d="M92 ${y} q100 65 212 -20 t274 -61" stroke="#9bc7b4" opacity=".38" stroke-width="1.5" fill="none"/>`;
}
terrain += '</g>';
// Kelp Reach (map pack), north of the neck at y = -1500: colder water, kelp beds and the Drowned Quarry.
// Placeholder art drawn from shapes; replace with painted pieces when they exist.
{
  defs.push('<linearGradient id="coldwater" x1="0" y1="-1500" x2="0" y2="-2120" gradientUnits="userSpaceOnUse"><stop stop-color="#0f3d4c" stop-opacity="0"/><stop offset=".25" stop-color="#0f3d4c" stop-opacity=".35"/><stop offset="1" stop-color="#0b2f3d" stop-opacity=".5"/></linearGradient>');
  let kelp = `<g clip-path="url(#sea)"><rect x="0" y="-2200" width="750" height="720" fill="url(#coldwater)"/>`;
  // The quarry: a dark, deep hole with cut-stone ledges stepping down from the west bank.
  kelp += '<ellipse cx="262" cy="-1965" rx="78" ry="50" fill="#06202c" opacity=".55"/><ellipse cx="262" cy="-1965" rx="48" ry="30" fill="#041820" opacity=".5"/>';
  let s = 91;
  const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 120; i++) {
    const y = -2060 + rnd() * 520, b = banks(y);
    const x = b.left + 16 + rnd() * (b.right - b.left - 32);
    // Keep the quarry hole and the three schools in open water.
    if (Math.hypot((x - 262) / 90, (y + 1965) / 60) < 1) continue;
    if ([[318, -1640], [430, -1815], [262, -1965]].some(([sx, sy]) => Math.hypot(x - sx, y - sy) < 34)) continue;
    const strands = 3 + Math.floor(rnd() * 3), lean = (rnd() - 0.5) * 18;
    for (let j = 0; j < strands; j++) {
      const ox = x + (j - strands / 2) * 4, len = 18 + rnd() * 20;
      const color = rnd() < 0.5 ? '#5d6e2c' : '#7a8638';
      kelp += `<path d="M${ox.toFixed(1)} ${y.toFixed(1)} q${(lean * 0.5).toFixed(1)} ${(-len * 0.5).toFixed(1)} ${lean.toFixed(1)} ${(-len).toFixed(1)}" stroke="${color}" stroke-width="${(2.5 + rnd() * 2).toFixed(1)}" fill="none" stroke-linecap="round" opacity=".75"/>`;
      kelp += `<circle cx="${(ox + lean).toFixed(1)}" cy="${(y - len).toFixed(1)}" r="2.2" fill="#9a9a46" opacity=".7"/>`;
    }
  }
  kelp += '</g>';
  // Cut stone on the quarry's west bank.
  for (let i = 0; i < 7; i++) {
    const y = -2030 + i * 22, b = banks(y);
    kelp += `<rect x="${(b.left - 30 - (i % 3) * 6).toFixed(1)}" y="${y}" width="${34 + (i % 2) * 10}" height="16" rx="2" fill="#cfc6b0" stroke="#8d846c" stroke-width="2" transform="rotate(${(i % 2 ? -6 : 5)} ${b.left} ${y})"/>`;
  }
  for (let i = 0; i < 10; i++) {
    const y = -1980 + i * 48, bank = banks(y), size = 30 + 30 * (0.5 + 0.5 * Math.cos(i * 1.7));
    const x = i % 2 ? bank.left - size * .7 : bank.right - size * .25;
    kelp += tile('rocks', x, y, size, size * .75, true);
  }
  terrain += kelp;
}
// Reed fringes and paired lantern piles mark the navigable southern inlet.
for (let y = 2130; y < seaEnds.south - 8; y += 6) {
  const bank = banks(y);
  for (const side of [-1, 1]) {
    const spread = 10 + 22 * Math.sin(y * 1.7 + side);
    const x = side === -1 ? bank.left - spread : bank.right + spread;
    const height = 7 + (y % 13);
    terrain += `<g transform="translate(${x.toFixed(1)} ${y})">
      <ellipse rx="10" ry="3" fill="#577b57" opacity=".5"/>
      <path d="M-5 1l-5-${height} 8 9-1-15 4 13 5-9-3 12z" fill="#60794a"/>
      <path d="M0 1l-2-${height}m5 13 5-11" fill="none" stroke="#c2b670" stroke-width="1.3"/>
    </g>`;
  }
}
for (const y of [estuaryGate, 2395, 2610]) {
  const b = banks(y);
  for (const x of [b.left + 8, b.right - 8]) {
    terrain += `<g transform="translate(${x} ${y})"><ellipse cy="4" rx="8" ry="3" fill="#496f65"/>
      <path d="M-2 4v-18h4V4" fill="#685137"/><path d="m-6-15 2-9h8l2 9z" fill="#ffe7a3" stroke="#675633"/>
      <path d="m-6-24 6-5 6 5z" fill="#995c3b"/></g>`;
  }
}
for (let i = 0; i < 32; i++) {
  const y = 78 + i * 61,
    b = banks(y),
    w = 33 + ((i * 23) % 55),
    x = i % 2 ? b.right - w * 0.15 : b.left - w * 0.87;
  terrain += tile(i % 4 ? 'rocks' : 'sand', x, y - w * 0.49, w, w * 0.62, true);
}
for (const p of pieces) {
  if (p.solid && p.art !== 'pier') {
    terrain +=
      '<ellipse cx="' +
      p.x +
      '" cy="' +
      (p.y + p.h * 0.21) +
      '" rx="' +
      p.w * 0.53 +
      '" ry="' +
      p.h * 0.31 +
      '" fill="#77cbb8" stroke="#c2eee1" stroke-width="1.3" opacity=".65"/>';
  }
  terrain += tile(p.art, p.x - p.w / 2, p.y - p.h / 2, p.w, p.h);
}
function render(x, y, w, h, scale, content, definitions = '') {
  return sharp(
    Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' +
        w * scale +
        '" height="' +
        h * scale +
        '" viewBox="' +
        [x, y, w, h].join(' ') +
        '"><defs>' +
        definitions +
        '</defs>' +
        content +
        '</svg>',
    ),
  );
}
const file = (name) => fileURLToPath(new URL(name, output));
for (let i = 0; i < map.strips; i++) {
  await render(
    map.left,
    map.top + i * map.stripHeight,
    map.width,
    map.stripHeight + map.bleed,
    1.5,
    terrain,
    defs.join(''),
  )
    .jpeg({ quality: 87, mozjpeg: true })
    .toFile(file(i === 0 ? 'coast-bell.jpg' : i === 1 ? 'coast-outer.jpg' : 'coast-' + (i - 2) + '.jpg'));
}
async function sprite(name, x, y, w, h, content, definitions = '') {
  await render(x, y, w, h, 3, content, definitions)
    .png()
    .toFile(file(name + '.png'));
}
// Feather the tidal banks into the coastal water using the bay's own sand texture.
const flatTexture = await sharp(await readFile(new URL(assets.land,dir))).resize(410,348,{fit:'cover'}).removeAlpha().raw().toBuffer();
const clamp01 = n => Math.max(0,Math.min(1,n));
for (const day of [1,2]) {
  const width=410, height=348, pixels=Buffer.alloc(width*height*4);
  for (let j=0;j<height;j++) for (let i=0;i<width;i++) {
    const x=475+i/2, y=-1387+j/2, index=j*width+i;
    const grain=flatTexture[index*3]/255-.68;
    const ripple=Math.sin(x*.21+y*.09)*1.5+Math.sin(y*.31-x*.07)*1.1;
    const shoal=Math.hypot((x-589)/95,(y+1300)/68);
    const edge=clamp01((1-shoal)*5+.10*Math.sin(y*.17)+grain*.45);
    const pool=(1-Math.hypot((x-permitPool.x)/45,(y-permitPool.y)/52))*39;
    const channel=15-Math.hypot(Math.max(0,x-(flatsMouth.x+80)),y-channelY(day,x));
    const wet=clamp01(.52+(Math.max(channel,pool)+ripple)/14);
    const light=grain*60+2.4*Math.cos(y*1.3+.5*Math.sin(x*.17)+.19*x);
    const fade=clamp01((x-475)/37);
    const colors=[229-131*wet,205-22*wet,150+21*wet];
    for(let c=0;c<3;c++) pixels[index*4+c]=Math.max(0,Math.min(255,colors[c]+light));
    pixels[index*4+3]=Math.round(255*edge*fade*.94);
  }
  await sharp(pixels,{raw:{width,height,channels:4}}).png().toFile(file(day===1?'flats-ebb.png':'flats-flood.png'));
}
// A separate tidal inlet cuts into the north bank of the flats.
const inletWidth=284, inletHeight=354;
const inletWater=await sharp(await readFile(new URL(assets.water,dir))).resize(inletWidth,inletHeight).removeAlpha().raw().toBuffer();
const inlet=Buffer.alloc(inletWidth*inletHeight*4);
for (let j=0;j<inletHeight;j++) for (let i=0;i<inletWidth;i++) {
  const x=534+i/2,y=-1494+j/2,n=j*inletWidth+i;
  const basin=(1-Math.hypot((x-raceCenter.x)/65,(y-raceCenter.y)/48))*46;
  const neck=Math.min(passageWidth(y)-Math.abs(x-raceGate.x),y-raceCenter.y);
  const depth=Math.max(basin,neck)+1.1*Math.sin(x*.42+y*.28);
  const wet=clamp01(depth/12),sand=clamp01((depth+5)/5);
  const grain=(inletWater[n*3+1]-100)*.35;
  const colors=[187-147*wet,167-29*wet,119+34*wet];
  for(let c=0;c<3;c++)inlet[n*4+c]=Math.min(255,Math.max(0,colors[c]+grain+4*Math.sin(y*.6+x*.13)));
  inlet[n*4+3]=Math.round(255*sand*clamp01((-1320-y)/20));
}
await sharp(inlet,{raw:{width:inletWidth,height:inletHeight,channels:4}}).png().toFile(file('oyster-inlet.png'));
// The sheltered cut has two straight ranges opening onto the abandoned landing.
const lampWidth=426, lampHeight=516;
const lampTexture=await sharp(await readFile(new URL(assets.water,dir))).resize(lampWidth,lampHeight).removeAlpha().raw().toBuffer();
const lampBed=Buffer.alloc(lampWidth*lampHeight*4);
function rangeDepth(x,y,a,b) {
  const dx=b.x-a.x,dy=b.y-a.y;
  const t=clamp01(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy));
  return 19-Math.hypot(x-a.x-t*dx,y-a.y-t*dy);
}
for(let j=0;j<lampHeight;j++) for(let i=0;i<lampWidth;i++) {
  const x=494+i/2,y=-1708+j/2,n=j*lampWidth+i;
  const pool=(1-Math.hypot((x-landingCenter.x)/76,(y-landingCenter.y)/64))*64;
  const edge=Math.max(pool,rangeDepth(x,y,lampRoute[0],lampRoute[1]),rangeDepth(x,y,lampRoute[1],lampRoute[2]))
    +1.5*Math.sin(x*.29+y*.06)+Math.sin(y*.3);
  const shallow=clamp01((edge+1)/8), deep=clamp01((edge-5)/20);
  const colors=[97-47*shallow-25*deep,108-14*shallow-31*deep,71+17*shallow-12*deep];
  const grain=(lampTexture[n*3+1]-100)*.45+Math.sin(x*.8+y*.42)*2;
  for(let c=0;c<3;c++)lampBed[n*4+c]=clamp01((colors[c]+grain)/255)*255;
  lampBed[n*4+3]=255*clamp01((edge+15)/12)*clamp01((-1452-y)/16);
}
const bedPng=await sharp(lampBed,{raw:{width:lampWidth,height:lampHeight,channels:4}}).png().toBuffer();
const canopy=[];
for(let i=0;i<90;i++) {
  const t=i*Math.PI*2/45;
  let x,y;
  if(i<45){ x=601+82*Math.cos(t); y=-1619+66*Math.sin(t); if(y>-1570 && x<618 && x>570)continue; }
  else {const u=(i-45)/44,side=i%2?1:-1; x=(u<.5?605-88*u:561+86*(u-.5))+side*(25+3*Math.sin(20*u)); y=-1475-u*111; if(y< -1560 && side>0)continue;}
  const size=7+4*Math.sin(i*2)**2;
  const leaves=Array.from({length:12},(_,j)=>{
    const a=j*2.4+i,r=Math.sqrt(j/12)*size*.91,lx=r*Math.cos(a),ly=r*Math.sin(a)-2;
    return `<path transform="translate(${lx} ${ly}) rotate(${a*63})" d="M-2 0q1-2 4-1q-1 2-4 1Z" fill="${['#6e825a','#596f4f','#788763','#394f43'][j%4]}"/>`;
  }).join('');
  canopy.push(`<g transform="translate(${x} ${y})"><ellipse rx="${size+2}" ry="${size}" fill="#394c42"/><circle cx="-3" cy="-3" r="${size*.8}" fill="#425e50"/><circle cx="2" cy="-4" r="${size*.6}" fill="#536e57"/><path d="m-4 1 2-3 3 -1" fill="none" stroke="#728366" opacity=".7"/>${leaves}</g>`);
}
await sprite('lamp-passage',494,-1708,213,258,
  '<image x="494" y="-1708" width="213" height="258" xlink:href="data:image/png;base64,'+bedPng.toString('base64')+'"/>'+canopy.join(''));
// Reuse one banked, dark-tipped gull at different angles over the run.
// Painted underwater hull and single broad-backed fish in the same palette as the bay.
await sprite('wreck', -54, -34, 108, 68, `
  <g transform="rotate(-23)">
    <ellipse cx="1" cy="5" rx="49" ry="19" fill="#12566a" opacity=".45"/>
    <path d="M-45 3Q-32-16-7-15L6-14 1-8-24-5-37 3-22 8 1 11 12 7 20 12Q-10 26-45 3Z" fill="#756d50" stroke="#24585b" stroke-width="2"/>
    <path d="M9-13Q31-14 46-2 40 10 26 13L21 9 34 3 39-2 23-7 15-6Z" fill="#99895e" stroke="#325e5a" stroke-width="2"/>
    <path d="m-38 3 32-3 5 3-34 3zm43-3 30-4-3 4-24 4z" fill="#bc9e72"/>
    <path d="M-28-9q-5 9 1 19m8-23q-5 14 2 26m11-27q-4 12 1 20m22-22q5 9 3 17m8-16 2 11" fill="none" stroke="#415e55" stroke-width="5"/>
    <path d="m-29-10-2 6m12-9-2 7m13-8-1 5m25-9 3 6m8-4 2 4" stroke="#d4b88a" stroke-width="2.4" stroke-linecap="round"/>
    <path d="m-14 19 19 3 6-2-22-4zm30-17 15 3 4-2-17-4z" fill="#a39973"/>
    <path d="m-34 13-4-10 5 5 1-9 2 12m55 1-2-11 4 5 3-10-1 15" fill="#448478"/>
  </g>`);
await sprite('wreck-grouper', -23, -11, 46, 22, `
  <path d="M-15-2-22-7q-2 6 0 13l8-4Q-7 10 6 7q9 0 15-5l-2-2 2-2Q12-10 0-7l-5-3-5 2-2 4Z" fill="#254c50" stroke="#194753" stroke-width="1.3"/>
  <path d="M-12-1Q0-9 14-4l3 2-10-1-9 3Z" fill="#819379"/>
  <path d="m-7-4 3 5m2-6 3 5m2-6 3 5m2-5 2 3" stroke="#425f58" stroke-width="2.5"/>
  <path d="m5 2-4 7 7-3 2-4" fill="#71816a"/>
  <circle cx="14.5" cy="-2.7" r="1.55" fill="#f4d18d"/><circle cx="15" cy="-2.7" r=".8" fill="#173f48"/>`);
await sprite(
  'gull',
  -15,
  -8,
  30,
  16,
  '<path d="M-14 3Q-10-5-4-4L0-1Q7-8 14-5L9-1Q5-1 2 2L0 5-2 2Q-7-2-14 3Z" fill="#fff8de" stroke="#384f57" stroke-width=".85"/><path d="M-14 3l3-5 3-1-2 3zm28-8-4 4-3 0 3-3z" fill="#395462"/><path d="m-1-1 1-4 1 4" fill="#eab64e"/>',
);
const runners = [
  [-22, -2],
  [-15, 7],
  [-8, -8],
  [1, 1],
  [11, -5],
  [18, 6],
  [24, -1],
];
await sprite(
  'mackerel-run',
  -35,
  -15,
  70,
  30,
  runners
    .map(
      ([x, y]) =>
        `<g transform="translate(${x} ${y})"><path d="M-5 0q6-5 12 0-6 5-12 0l-5 3v-6z" fill="#185869"/><path d="M-3 0q4-2 8 0" fill="none" stroke="#ace1d7" stroke-width="1.1"/></g>`,
    )
    .join(''),
);
for (const motor of [false, true])
  for (const cooler of [false, true]) {
    let boat =
      '<ellipse cx="-1" cy="4" rx="33" ry="12" fill="#14475b" opacity=".32"/>' +
      tile('hull', -32, -13.5, 64, 27);
    if (cooler) boat += tile('cooler', -23, -6, 13, 11, true);
    if (motor)
      boat +=
        '<path d="M-28 -4h-6v9h6" fill="#3c5358"/><rect x="-38" y="-6" width="11" height="12" rx="3" fill="#304e65" stroke="#d2ddce"/><path d="M-37 -3h9" stroke="#e1a365" stroke-width="1.6"/>';
    await sprite(
      'skiff' + (motor ? '-motor' : '') + (cooler ? '-cooler' : ''),
      -40,
      -18,
      80,
      36,
      boat + tile('fisher', -8, -10, 18, 21, true),
      defs.filter((d) => /^<image id="(hull|fisher|cooler)"/.test(d)).join(''),
    );
  }
for (const gold of [false, true]) {
  const marks = [
    [-13, 0],
    [1, -6],
    [11, 5],
    [-5, 8],
  ]
    .map(
      ([x, y]) =>
        '<path transform="translate(' +
        x +
        ' ' +
        y +
        ') rotate(-12)" d="M-6 0q5-4 12 0-6 4-12 0l-4 2v-4z" fill="' +
        (gold ? '#ffd265' : '#174d68') +
        '"/>',
    )
    .join('');
  await sprite(gold ? 'school-gold' : 'school', -26, -15, 52, 30, marks);
}
for (const near of [false, true]) {
  await sprite(
    near ? 'ripple-near' : 'ripple',
    -33,
    -17,
    66,
    34,
    '<ellipse rx="31" ry="15" fill="none" stroke="' +
      (near ? '#fffae0' : '#bcf3e5') +
      '" stroke-width="' +
      (near ? 2 : 1.4) +
      '" stroke-dasharray="34 9 13 8"/>',
  );
}
for (const red of [false, true]) {
  await sprite(
    red ? 'buoy-red' : 'buoy',
    -11,
    -22,
    22,
    32,
    '<ellipse cy="4" rx="9" ry="3" fill="none" stroke="#b9e8df"/><path d="M-5 2l2-8h6l2 8q-5 5-10 0" fill="' +
      (red ? '#cf5136' : '#e9ab40') +
      '" stroke="#37545a" stroke-width="1.2"/><path d="M-3 -3h6" stroke="#fff4c6" stroke-width="2"/><path d="M0 -6v-13l8 3-8 4" fill="#ffdf68" stroke="#425e5a"/>',
  );
}
