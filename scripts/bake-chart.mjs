import sharp from 'sharp';
import { terrainBounds } from '../src/terrainBounds.ts';

const strips = ['bell', 'outer', '0', '1', '2', '3', '4'];
const { left, top, width, stripHeight } = terrainBounds;
const layers = await Promise.all(strips.map(async (id, i) => ({
  input: await sharp('assets/bay/baked/coast-' + id + '.jpg')
    .resize(width, stripHeight + terrainBounds.bleed, { fit: 'fill' })
    .extract({ left: 0, top: 0, width, height: stripHeight }).png().toBuffer(),
  left: 0, top: i * stripHeight,
})));
const coast = await sharp({ create: { width, height: stripHeight * strips.length, channels: 3, background: '#429fa0' } })
  .composite(layers).png().toBuffer();
for (const [name, north, south] of [['harbor', 65, 2790], ['banks', -1500, 65], ['passages', -1760, -810], ['kelp', -2160, -1440]]) {
  await sharp(coast).extract({ left: -100 - left, top: north - top, width: 900, height: south - north })
    .resize(720, 720, { fit: 'fill' }).modulate({ saturation: 0.78, brightness: 1.08 })
    .jpeg({ quality: 84 }).toFile('assets/menus/chart-' + name + '.jpg');
}
