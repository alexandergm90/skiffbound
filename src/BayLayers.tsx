import React, { memo } from 'react';
import {
  Image,
  View,
  StyleSheet,
  type ImageSourcePropType,
} from 'react-native';
import Svg, { G, Circle, Ellipse, Image as SvgImage, Path, Rect } from 'react-native-svg';
import { FerryWater } from './FerryWater';
import { SkiffPennant } from './TrimmingsArt';
import type { Pennant } from './trimmings';
import { Brass, Gulls, HungBell } from './ShedArt';
import { harborMounts } from './shed';
import { LampWater } from './LampWater';
import { lampRoute } from './pilings';
import { OysterWater } from './OysterWater';
import { raceGate } from './oyster';
import { FlatsWater } from './FlatsWater';
import { flatsMouth } from './flats';
import { terrainBounds as map } from './terrainBounds';
import {
  banks,
  harborSites,
  estuaryGate,
  seaEnds,
  kelpGate,
  fallingTide,
  driftFloat,
  reedRise,
  buoys,
  patches,
  schoolAt,
  distance,
  mackerelRunAt,
  castRange,
  tide,
  wreck,
  type Point,
} from './bay';
import type { WorldFrame } from './Scene';
import type { Save } from './campaign';
import { buildingIds } from './harbor';
import { harborArt } from './harborArt';
import { driftSeconds, hookedGrouper } from './fight';
import { flotsamSites, seaEvents } from './seaFinds';
import { ribbonPass, westReef } from './ribbon';
import { RibbonShark } from './RibbonArt';
import { baitTrail, deepSchool } from './baitwell';
import { grounds, windSign, type Ground } from './offshore';
import { soundingBuoys } from './bell';
import { baitAtReef, castGuide, crest, onReef } from './needle';
import { channel, channelEntry, shoalAt, tunaPass } from './longfin';
import { TunaShadow } from './TunaShadow';

const coasts = [
  require('../assets/bay/baked/coast-bell.jpg'),
  require('../assets/bay/baked/coast-outer.jpg'),
  require('../assets/bay/baked/coast-0.jpg'),
  require('../assets/bay/baked/coast-1.jpg'),
  require('../assets/bay/baked/coast-2.jpg'),
  require('../assets/bay/baked/coast-3.jpg'),
  require('../assets/bay/baked/coast-4.jpg'),
];
const art = {
  wreck: require('../assets/bay/baked/wreck.png'),
  grouper: require('../assets/bay/baked/wreck-grouper.png'),
  gull: require('../assets/bay/baked/gull.png'),
  runners: require('../assets/bay/baked/mackerel-run.png'),
  boat: require('../assets/bay/baked/skiff.png'),
  motor: require('../assets/bay/baked/skiff-motor.png'),
  cooler: require('../assets/bay/baked/skiff-cooler.png'),
  both: require('../assets/bay/baked/skiff-motor-cooler.png'),
  fish: require('../assets/bay/baked/school.png'),
  gold: require('../assets/bay/baked/school-gold.png'),
  ripple: require('../assets/bay/baked/ripple.png'),
  near: require('../assets/bay/baked/ripple-near.png'),
  red: require('../assets/bay/baked/buoy-red.png'),
  yellow: require('../assets/bay/baked/buoy.png'),
};
export const localX = (x: number, k: number) => (x - map.left) * k;
export const localY = (y: number, k: number) => (y - map.top) * k;
const styles = StyleSheet.create({
  sprite: { position: 'absolute', top: 0, left: 0 },
});

// Keep nearby strips warm while limiting decoded texture memory on the phone.
export const Coast = memo(function Coast({
  k,
  first,
  last,
}: {
  k: number;
  first: number;
  last: number;
}) {
  return (
    <>
      {coasts.map(
        (source, i) =>
          i >= first &&
          i <= last && (
            <Image
              key={i}
              source={source}
              fadeDuration={0}
              resizeMode="stretch"
              style={{
                position: 'absolute',
                left: 0,
                top: i * map.stripHeight * k,
                width: map.width * k,
                height: (map.stripHeight + map.bleed) * k,
              }}
            />
          ),
      )}
    </>
  );
});
function Sprite({
  source,
  x,
  y,
  w,
  h,
  k,
  angle = 0,
  opacity = 1,
  zoom = 1,
  id,
}: {
  source: ImageSourcePropType;
  x: number;
  y: number;
  w: number;
  h: number;
  k: number;
  angle?: number;
  opacity?: number;
  zoom?: number;
  id?: string;
}) {
  return (
    <Image
      source={source}
      testID={id}
      fadeDuration={0}
      resizeMode="stretch"
      style={[
        styles.sprite,
        {
          width: w * k,
          height: h * k,
          opacity,
          transform: [
            { translateX: localX(x - w / 2, k) },
            { translateY: localY(y - h / 2, k) },
            { rotate: angle + 'rad' },
            { scale: zoom },
          ],
        },
      ]}
    />
  );
}
const HarborHouses = memo(function HarborHouses({ k, harbor }: { k: number; harbor: Save['harbor'] }) {
  return <>{buildingIds.map(id => {
    const { x, y, w, h } = harborSites[id];
    return <Sprite key={id} id={'harbor-' + id} source={harborArt[id].levels[harbor?.[id] ?? 0]}
      x={x} y={y - h / 2} w={w} h={h} k={k} />;
  })}</>;
});

/** A pennant over a building whose next level the skipper can fund: tap it to dock and rebuild. */
function WorksFlag({ id, k, time }: { id: keyof typeof harborSites; k: number; time: number }) {
  const { x, y, h } = harborSites[id];
  const size = 40, sway = Math.sin(time * 2.1 + x) * 1.5;
  return <View pointerEvents="none" testID={'harbor-ready-' + id} style={[styles.sprite, {
    width: size * k, height: size * k * 1.2,
    transform: [{ translateX: localX(x - size * 0.27, k) }, { translateY: localY(y - h - size * 0.85, k) }],
  }]}>
    <Svg width="100%" height="100%" viewBox="0 0 30 36">
      <Circle cx={17} cy={10} r={9.5} fill="#ffe7a3" opacity={0.55 + sway * 0.12} />
      <Path d="M8 4V35" stroke="#4b3517" strokeWidth={2} strokeLinecap="round" />
      <Path d={`M9 4 L27 ${8 + sway} L9 ${14 + sway * 0.5}Z`} fill="#c8483a" stroke="#7d2a20" strokeWidth={1} />
      <G transform={`translate(15 ${9 + sway * 0.4}) rotate(-35)`}>
        <Rect x={-0.9} y={-1} width={1.8} height={6.5} rx={0.6} fill="#fff1d2" />
        <Rect x={-3.2} y={-3} width={6.4} height={2.6} rx={0.6} fill="#fff1d2" />
      </G>
    </Svg>
  </View>;
}

/** A line of floats across the neck below Kelp Reach, shown until the map pack opens it. */
export function KelpBoom({ k, time }: { k: number; time: number }) {
  const y = kelpGate + 4, b = banks(y), left = b.left - 8, width = b.right - b.left + 16;
  const floats = 7;
  return <View pointerEvents="none" testID="kelp-boom" style={{ position: 'absolute', top: 0, left: 0, width: width * k, height: 24 * k,
    transform: [{ translateX: localX(left, k) }, { translateY: localY(y - 12, k) }] }}>
    <Svg width="100%" height="100%" viewBox={`0 0 ${width} 24`}>
      <Path d={`M0 12 Q${width / 2} ${17 + Math.sin(time) * 1.5} ${width} 12`} stroke="#3a2a14" strokeWidth={1.6} fill="none" />
      {Array.from({ length: floats }, (_, i) => {
        const t = (i + 1) / (floats + 1), x = t * width, bob = Math.sin(time * 1.8 + i) * 1.2;
        const sag = 12 + 4 * Math.sin(Math.PI * t) + bob;
        return <G key={i}><Ellipse cx={x} cy={sag} rx={5} ry={3.6} fill={i % 2 ? '#f3e7cf' : '#c8483a'} stroke="#3a2a14" strokeWidth={0.8} /></G>;
      })}
    </Svg>
  </View>;
}
export function HarborBuildings({ k, harbor, time, ready = '' }: { k: number; harbor: Save['harbor']; time: number; ready?: string }) {
  const smoke = harborSites.smokehouse, light = harborSites.lighthouse;
  const drift = Math.sin(time * 0.8);
  const angle = Math.sin(time * 0.43) * 0.28;
  const reach = 122;
  return <>
    <HarborHouses k={k} harbor={harbor} />
    {ready.split(',').filter(Boolean).map(id => <WorksFlag key={id} id={id as keyof typeof harborSites} k={k} time={time} />)}
    {(harbor?.smokehouse ?? 0) >= 2 && <Sprite id="harbor-smoke" source={require('../assets/harbor/smoke.png')}
      x={smoke.x - smoke.w * 0.26 + drift * 1.5} y={smoke.y - smoke.h - 11 + drift}
      w={15} h={26} k={k} angle={drift * 0.09} opacity={0.66 + drift * 0.08} />}
    {harbor?.lighthouse === 3 && <Sprite id="harbor-beam" source={require('../assets/harbor/lighthouse-beam.png')}
      x={light.x + light.w * 0.04 + Math.cos(angle) * reach / 2}
      y={light.y - light.h * 0.86 + Math.sin(angle) * reach / 2}
      w={reach} h={34} k={k} angle={angle} opacity={0.46} />}
  </>;
}

function CastMark(){
  return <G><Path d="m0-5 7 5-7 5-7-5Z" stroke="#fff1b4" strokeWidth="1.3" fill="#9d752d"/><Circle r="1.6" fill="#fff4d0"/></G>;
}
const chests = [require('../assets/boat/cooler-2.png'), require('../assets/boat/cooler-3.png')];
/** The outboard at the stern, as baked into the level 1 sprite but repainted for levels 2 and 3. */
function MapMotor({ level }: { level: number }) {
  const cowl = level >= 3 ? '#1f7a5e' : '#304e65', stripe = level >= 3 ? '#f1e2bb' : '#e0533a';
  return <G>
    <Path d="M-28 -4h-6v9h6" fill="#3c5358" />
    <Rect x={-38} y={-6} width={11} height={12} rx={3} fill={cowl} stroke="#d2ddce" />
    <Path d="M-37 -3h9" stroke={stripe} strokeWidth={1.8} />
    <Circle cx={-34} cy={-5.6} r={1.3} fill="#d9aa4e" />
    {level >= 3 && <G><Circle cx={-39.2} cy={0} r={2.3} fill="#d8a74a" stroke="#6b4a1c" strokeWidth={0.6} /><Circle cx={-39.2} cy={0} r={0.8} fill="#fff3cf" /></G>}
  </G>;
}
/**
 * The player's skiff on the bay. Levels are 0 (not owned) to 3. The baked sprites hold the level 1 motor and cooler;
 * upgraded ones are drawn over a sprite baked without them.
 */
export const Skiff = memo(function Skiff({
  k,
  motor,
  cooler,
  pennant,
}: {
  k: number;
  motor: number;
  cooler: number;
  pennant?: Pennant;
}) {
  const bakedMotor = motor === 1, bakedCooler = cooler === 1;
  const source = bakedMotor
    ? bakedCooler
      ? art.both
      : art.motor
    : bakedCooler
      ? art.cooler
      : art.boat;
  return (
    <View style={{ width: 80 * k, height: 36 * k }}>
      <Image
        source={source}
        fadeDuration={0}
        resizeMode="stretch"
        style={{ width: 80 * k, height: 36 * k }}
      />
      {(motor > 1 || cooler > 1 || !!pennant) && <Svg pointerEvents="none" width={80 * k} height={36 * k} viewBox="-40 -18 80 36" style={StyleSheet.absoluteFill}>
        {cooler > 1 && <SvgImage href={chests[Math.min(cooler, 3) - 2]} x={-25} y={-8.5} width={20} height={13} preserveAspectRatio="xMidYMid meet" />}
        {motor > 1 && <MapMotor level={motor} />}
        {!!pennant && <SkiffPennant id={pennant} sway={0} />}
      </Svg>}
    </View>
  );
});
type WaterProps = { world: WorldFrame; k: number; h: number; tick: number };
// The camera and hull follow the simulation at display cadence. Small ripples
// and current streaks can move more slowly while sharing that camera transform.
export const WaterLife = memo(function WaterLife({
  world,
  k,
  h,
  tick,
}: WaterProps) {
  const time = tick / 20,
    { camera, boat, fight } = world;
  const visible = (p: Point) =>
    Math.abs(camera.x - p.x) < 244 &&
    p.y > camera.y - h * 0.52 - 60 &&
    p.y < camera.y + h * 0.48 + 60;
  const run =
    world.runSeconds === null ? null : mackerelRunAt(world.runSeconds);
  const event = seaEvents[world.waterDay.event];
  const debris = flotsamSites[world.waterDay.site];
  const hooked = fight?.wreckGrouper && fight.phase === 'fight' ? hookedGrouper(fight, boat) : null;
  const pass = world.ribbonAvailable && !fight?.ribbon && visible(westReef) ? ribbonPass(world.ribbonSeconds) : null;
  const chase = world.chase;
  const trail = chase && visible(chase.origin) ? baitTrail(chase) : null;
  const approach = fight?.baitApproach;
  let shadow = trail && chase?.follows && chase.elapsed >= 1.6 ? { ...trail.shark, angle: trail.angle } : null;
  if (approach && fight?.target && (fight.phase === 'cast' || fight.phase === 'bite')) {
    const { from, hit, angle } = approach;
    const progress = Math.min(1, fight.age / (fight.biteAt ?? 1.45));
    const end = hit ? fight.target : { x: from.x + Math.cos(angle) * 53, y: from.y - 12 };
    shadow = { x: from.x + (end.x - from.x) * progress, y: from.y + (end.y - from.y) * progress,
      angle: Math.atan2(end.y - from.y, end.x - from.x) };
  }
  return (
    <>
      {pass && pass.pass !== world.spookedPass && <>
        <View testID="ribbon-shark" style={{ position: 'absolute', left: localX(pass.shark.x - 36,k),
          top: localY(pass.shark.y - 23,k), width: 72*k, height: 46*k }}>
          <Svg width="100%" height="100%" viewBox="-36 -23 72 46">
            <RibbonShark transform={'scale(' + pass.sign + ' 1)'} faded={pass.charge} />
            {!pass.charge && <Path d="M-27 4 q5 6 12 5 M10 7 q7 -1 10 -5" fill="none" stroke="#f5f1d1" strokeWidth="2" />}
          </Svg>
        </View>
        {pass.charge && <View testID="ribbon-bait" style={{ position: 'absolute', left: localX(pass.lead.x-17,k),
          top: localY(pass.lead.y-12,k), width: 34*k, height: 24*k }}>
          <Svg width="100%" height="100%" viewBox="-17 -12 34 24">
            <Path d="m-12 2 7 -4 -2 4z m10 -6 8 -4 -3 5z m1 10 7 -3 -2 4z" fill="#fff2b9"
              transform={'scale(' + pass.sign + ' 1)'} />
            <Ellipse cx="0" cy="2" rx={13 + 2*Math.sin(time*9)} ry="6" stroke="#e0f9e9" fill="none" strokeDasharray="7 5" />
          </Svg>
        </View>}
      </>}
      {world.ferrySign && <FerryWater world={world} k={k} visible={visible}/>}
      {world.bellSite && visible(harborMounts[world.bellSite]) && <View testID="installed-harbor-bell" style={{position:'absolute',
        left:localX(harborMounts[world.bellSite].x-40,k),top:localY(harborMounts[world.bellSite].y-40,k),width:80*k,height:72*k}}>
        <Svg width="100%" height="100%" viewBox="0 0 80 72"><Brass/>
          <HungBell x={40} y={30} scale={.48} time={world.harborRingAt===undefined?2:time-world.harborRingAt}/>
          {world.harborRingAt!==undefined && time-world.harborRingAt<1.65 && <G transform="translate(-18 -15) scale(.43)"><Gulls time={time-world.harborRingAt}/></G>}
        </Svg></View>}
      {world.ribbonPlaque && visible({ x: 153, y: 1784 }) &&
        <View testID="ribbon-pier-plaque" style={{ position: 'absolute', left: localX(131,k),
          top: localY(1771,k), width: 44*k, height: 27*k }}>
          <Svg width="100%" height="100%" viewBox="0 0 44 27">
            <Rect x="1" y="1" width="42" height="23" rx="4" fill="#e6c185" stroke="#765635" strokeWidth="2" />
            <RibbonShark transform="translate(24 13) scale(.55)" />
          </Svg>
        </View>}
      {!world.waterDay.hauled && visible(debris) && (
        <View testID="floating-salvage" style={{ position: 'absolute',
          left: localX(debris.x - 25, k), top: localY(debris.y - 15 + Math.sin(time * 2), k),
          width: 50 * k, height: 30 * k }}>
          <Svg width="100%" height="100%" viewBox="0 0 50 30">
            <Ellipse cx="25" cy="21" rx="20" ry="4" fill="#135767" opacity={0.45}/>
            <Path d="m33 8 1-6 12 2-7 4-5-1" fill="#f2ae46" stroke="#735832" strokeWidth="1.1"/>
            <Path d="m34 2-2 14" stroke="#634b33" strokeWidth="1.5"/>
            <Path d="m8 18 24-10 4 4-24 10zm8 3 23-9 3 3-23 9z" fill="#ae8255" stroke="#544d41"/>
            <Path d="m16 12 11-4 7 4v7l-12 4-6-4z" fill="#b47d49" stroke="#463e30" strokeWidth="1.6"/>
            <Path d="m19 11 6 4v7m1-13 6 4v7" fill="none" stroke="#e4bc79" strokeWidth="2"/>
          </Svg>
        </View>
      )}
      {world.estuaryOpen && visible(reedRise) && <DriftWater world={world} k={k} time={time} />}
      {camera.y < 300 && <OffshoreWater world={world} k={k} time={time} visible={visible} />}
      {visible(wreck.timbers) && (
        <Sprite source={art.wreck} {...wreck.timbers} w={108} h={68} k={k} />
      )}
      {world.wreckAvailable && visible(wreck.shadow) && (
        <>
          {!hooked && <Sprite source={distance(boat, wreck.shadow) <= castRange ? art.near : art.ripple}
            {...wreck.shadow} w={62} h={32} k={k} zoom={0.91 + Math.sin(time * 2) * 0.09} />}
          <Sprite id="wreck-grouper" source={art.grouper}
            x={hooked?.x ?? wreck.shadow.x} y={hooked?.y ?? wreck.shadow.y + Math.sin(time * 1.4) * 1.4}
            angle={hooked?.angle ?? 2.7 + Math.sin(time) * 0.13} w={46} h={22} k={k}
            zoom={1 - (hooked?.depth ?? 0) * 0.38} opacity={0.98 - (hooked?.depth ?? 0) * 0.48} />
        </>
      )}
      {buoys.map(
        (p, i) =>
          visible(p) && (
            <Sprite
              key={'b' + i}
              source={i ? art.yellow : art.red}
              x={p.x}
              y={p.y - 6 + Math.sin(time * 2 + i) * 0.9}
              w={22}
              h={32}
              k={k}
            />
          ),
      )}
      {camera.y - h * 0.52 < tide.south + 40 &&
        camera.y + h * 0.48 > tide.north - 40 && <Current k={k} time={time} />}
      {world.estuaryOpen && camera.y + h * 0.48 > estuaryGate &&
        <Current k={k} time={time} marshDay={world.day} />}
      {!world.estuaryOpen && visible({ x: 273, y: estuaryGate }) && (
        <View style={{ position: 'absolute', left: localX(banks(estuaryGate).left + 8, k),
          top: localY(estuaryGate - 5, k), width: (banks(estuaryGate).right - banks(estuaryGate).left - 16) * k,
          height: 9 * k }}>
          <Svg width="100%" height="100%" viewBox="0 0 100 9" preserveAspectRatio="none">
            <Path d="M0 4Q50 9 100 4" fill="none" stroke="#755536" strokeWidth={3}/>
            <Path d="M0 4Q50 9 100 4" fill="none" stroke="#f6ce78" strokeWidth={5} strokeDasharray="5 15"/>
          </Svg>
        </View>
      )}
      {run && visible(run) && (
        <>
          <Sprite
            source={distance(boat, run) <= castRange ? art.near : art.ripple}
            x={run.x}
            y={run.y}
            w={83}
            h={39}
            angle={run.heading}
            k={k}
            zoom={0.94 + 0.08 * Math.sin(time * 4)}
          />
          <Sprite
            id="mackerel-run"
            source={art.runners}
            x={run.x}
            y={run.y}
            w={68}
            h={29}
            k={k}
            angle={run.heading}
          />
          {[0, 1, 2].map((i) => {
            const phase = (world.runSeconds ?? 0) * 0.86 + (i * 2 * Math.PI) / 3;
            const rx = 37 + i * 4,
              ry = 18 + i * 2;
            return (
              <Sprite
                key={i}
                id={'run-gull-' + i}
                source={art.gull}
                x={run.x + rx * Math.cos(phase)}
                y={run.y - 28 + ry * Math.sin(phase) - i * 4}
                w={27 + i}
                h={15}
                k={k}
                angle={
                  Math.atan2(ry * Math.cos(phase), -rx * Math.sin(phase)) +
                  Math.PI / 2
                }
                zoom={1 + 0.07 * Math.sin(time * 5 + i)}
              />
            );
          })}
        </>
      )}
      {patches.map((school, i) => {
        const p = schoolAt(i, time, world.day);
        if (
          (school === deepSchool && (chase || approach)) ||
          (school.region === 'estuary' && !world.estuaryOpen) || !visible(p) ||
          (fight?.target && distance(p, fight.target) < 12)
        )
          return null;
        const near = distance(p, boat) <= castRange,
          pulse = (time * 0.6 + i * 0.18) % 1;
        return (
          <React.Fragment key={i}>
            {event.school === i && (
              <View testID="event-school" style={{ position: 'absolute', left: localX(p.x - 44, k),
                top: localY(p.y - 21, k), width: 88 * k, height: 42 * k }}>
                <Svg width="100%" height="100%" viewBox="0 0 88 42">
                  <Ellipse cx="44" cy="21" rx={34 + 7 * pulse} ry={13 + 5 * pulse} fill="none"
                    stroke={event.color} strokeWidth="1.4" opacity={0.6} />
                  <Path d="m14 14-3-5m6 3 1-6m48 23 4-5m-1 8 6-2" stroke={event.color} strokeWidth="2" />
                </Svg>
              </View>
            )}
            {near && <View pointerEvents="none" style={{position:'absolute',left:localX(p.x-34,k),top:localY(p.y-15,k),width:68*k,height:30*k}}>
              <Svg width="100%" height="100%" viewBox="0 0 68 30">
                <Path d="M2 12q5 7 12 8m-10-4q6 7 13 8M54 5q9 2 12 10" fill="none" stroke="#d2f4e4" strokeWidth="1.6" opacity={0.7+0.25*pulse}/>
              </Svg></View>}
            <Sprite
              id={'school-' + i}
              source={school.gold ? art.gold : art.fish}
              x={p.x}
              y={p.y}
              w={52}
              h={30}
              k={k}
              angle={0.06 * Math.sin(time * 3 + i)}
            />
          </React.Fragment>
        );
      })}
      {shadow && <View testID="following-shark" style={{ position: 'absolute', left: localX(shadow.x-27,k), top: localY(shadow.y-27,k), width: 54*k, height: 54*k }}>
        <Svg width="100%" height="100%" viewBox="-27 -27 54 54">
          <Path transform={'rotate(' + shadow.angle * 180 / Math.PI + ')'}
            d="M24 0Q18-6 7-5L-4-15l3 10q-9 1-14 4l-9-5 5 7-5 6 10-5q8 4 14 3l-4 9L8 5Q18 5 24 0Z"
            fill="#184659" stroke="#719ca1" strokeWidth="1" opacity={0.86}/>
        </Svg>
      </View>}
      {trail && <>
        <View testID="swimming-sardine" style={{ position: 'absolute', left: localX(trail.bait.x-13,k), top: localY(trail.bait.y-9,k), width: 26*k, height: 18*k }}>
          <Svg width="100%" height="100%" viewBox="-13 -9 26 18">
            <Path transform={'scale(' + trail.sign + ' 1)'} d="M8 0Q4-5-3-2l-5-3 1 5-1 4 5-3Q4 4 8 0Z"
              fill="#f7e4a8" stroke="#35596b" strokeWidth="1.2" />
            <Path d="M-9 3q5 5 12 3" fill="none" stroke="#e5f4e5"/>
          </Svg>
        </View>
        {trail.casting && <View testID="bait-crossing" style={{ position: 'absolute', left: localX(trail.crossing.x-14,k),
          top: localY(trail.crossing.y-8,k), width: 28*k, height: 16*k }}>
          <Svg width="100%" height="100%" viewBox="-14 -8 28 16"><CastMark/></Svg>
        </View>}
      </>}
    </>
  );
});
function OffshoreWater({ world, k, time, visible }: { world: WorldFrame; k: number; time: number; visible: (p: Point) => boolean }) {
  const bait = baitAtReef(world.day), guide = castGuide(world.boat,bait);
  const tracked = world.track && !world.channelCharted ? shoalAt(world.track.day,world.shoalSeconds) : null;
  const tuna = world.fight?.bluefin;
  const pass = tunaPass(world.channelTide,tuna ? tuna.passTime+world.fight!.age : time-(world.timeAtDiscovery??0));
  const entry=channelEntry(world.channelTide);
  return <>
    {visible(flatsMouth) && <FlatsWater world={world} k={k}/>}
    {world.flatsCharted && visible(raceGate) && <OysterWater world={world} k={k}/>}
    {world.lantern && (visible(lampRoute[0]) || visible(lampRoute[2])) && <LampWater world={world} k={k}/>}
    {tracked && visible(tracked) && distance(world.boat,tracked)<118 && <View testID="longfin-school" style={{
      position:'absolute',left:localX(tracked.x-27,k),top:localY(tracked.y-15,k),width:54*k,height:30*k}}>
      <Svg width="100%" height="100%" viewBox="-27 -15 54 30">
        <Path d="M-25 10q8 1 14-4m-10 8q9 0 16-5" fill="none" stroke="#e5fff2" strokeWidth="1.5"/>
        {[0,1,2,3,4,5].map(i=><Path key={i} d="m-5 1 6-3 4 0-3 3-5 1Z" fill="#e4ead2"
          transform={`translate(${i*4-10} ${Math.sin(i*2+time*3)*5})`}/>)}
      </Svg>
    </View>}
    {world.channelCharted && visible(channel) && <View style={{position:'absolute',left:localX(entry.x-86,k),top:localY(entry.y-34,k),width:172*k,height:68*k}}>
      <Svg width="100%" height="100%" viewBox="-86 -34 172 68">
        <Path d="M-84 23Q-28-27 22-16t61-9M-78 28q48-40 96-38t66-10" stroke="#81b9bd" strokeWidth="1" opacity=".64" fill="none"/>
        {(!tuna || world.fight?.phase!=='fight') && <React.Fragment>
          {[0,1,2,3,4,5,6,7,8,9].map(i=>{
            const x=-47+(i%5)*21, spread=pass.visible?Math.max(0,1-Math.abs(x-(pass.x-entry.x))/43):0;
            return <Path key={i} d="m-5 0 6-2 4 1-5 2Z" fill="#e6e9d6"
              transform={`translate(${x+Math.sin(time*3+i)*3} ${(i<5?-1:1)*(4+spread*13)+Math.sin(time*4+i)*2})`}/>;
          })}
          {pass.visible && <TunaShadow transform={`translate(${pass.x-entry.x} ${pass.y-entry.y}) scale(${pass.sign} .9)`}/>}
          {pass.casting && <Path testID="tuna-bait-gap" d="m-10-7 10 7-10 7m-5-16 9 5m-9 13 9-5" fill="none" stroke="#d8f3e4" strokeWidth="1.5"
            transform={`translate(${pass.lead.x-entry.x} ${pass.lead.y-entry.y}) scale(${pass.sign} 1)`}/>}
        </React.Fragment>}
      </Svg>
    </View>}
    {world.reefCharted && visible(crest) && <>
    <View style={{position:'absolute',left:localX(crest.x-55,k),top:localY(crest.y-33,k),width:110*k,height:66*k}}>
      <Svg width="100%" height="100%" viewBox="-55 -33 110 66">
        <Path d="M-48 15q-10-14 14-32Q-6-32 29-19q28 5 16 26Q24 24-4 25q-26 5-44-10Z" fill="#55978c" opacity=".44"/>
        <Path d="m-32 11 12-17 22-11 22 6 10 12-21 8-25 9Zm17-4 12-13 15-3 8 7-14 7Z" fill="#a0b5a0" stroke="#4d8980" opacity=".7"/>
      </Svg>
    </View>
    <View testID="needle-bait" style={{position:'absolute',left:localX(bait.x-24,k),top:localY(bait.y-15,k),width:48*k,height:30*k}}>
      <Svg width="100%" height="100%" viewBox="-24 -15 48 30">
        <Ellipse cx="0" cy="0" rx={15+3*Math.sin(time*3)} ry="9" fill="none" stroke="#c9f2dc" strokeDasharray="8 8"/>
        {[0,1,2,3,4].map(i => <Path key={i} d="m-4 0 5-2 3 2-3 1Z" fill="#fff0b4"
          transform={`translate(${(i-2)*(4+3*Math.sin(time*2))} ${4*Math.sin(time*3+i*2)})`}/>)}
      </Svg>
    </View>
    {onReef(world.boat) && !world.fight && distance(world.boat,guide) <= castRange && <View testID="reef-cast-guide"
      style={{position:'absolute',left:localX(guide.x-8,k),top:localY(guide.y-6,k),width:16*k,height:12*k}}>
      <Svg width="100%" height="100%" viewBox="0 0 16 12"><G transform="translate(8 6)"><CastMark/></G></Svg>
    </View>}
  </>}{world.surveying && soundingBuoys.map((b,i) => visible(b) && <View key={b.name} testID={'spar-'+i} style={{position:'absolute',left:localX(b.x-13,k),top:localY(b.y-22,k),width:26*k,height:35*k}}>
    <Svg width="100%" height="100%" viewBox="0 0 26 35"><Ellipse cx="13" cy="28" rx="11" ry="4" fill="#b3e1d7" opacity=".7"/>
      <Path d="M8 28l3-23h4l3 23q-4 4-10 0Z" fill="#f9db9b" stroke="#284d55" strokeWidth="2"/>
      <Path d="m10 14 6-3m-7 11 8-4" stroke={world.readings?.includes(i)?'#357b68':'#bc633e'} strokeWidth="4"/>
    </Svg></View>)}
    {(['sounding','gale','bell'] as Ground[]).map((id) => {
    const g = grounds[id], open = world.offshoreDepth >= g.depth;
    const b = banks(g.gate), x = (b.left+b.right)/2;
    const sign = windSign(world.day);
    return <React.Fragment key={id}>
      {visible({ x, y: g.gate }) && <>
        <Sprite source={open ? art.yellow : art.red} x={b.left+15} y={g.gate} w={20} h={32} k={k}/>
        <Sprite source={open ? art.yellow : art.red} x={b.right-15} y={g.gate} w={20} h={32} k={k}/>
        {!open && <View style={{position:'absolute',left:localX(b.left+15,k),top:localY(g.gate,k),width:(b.right-b.left-30)*k,height:3*k,backgroundColor:'#e2bf79'}}/>}
      </>}
      {id === 'bell' && open && visible(g.rise) && <View testID="bell-buoy" style={{position:'absolute',left:localX(g.rise.x-22,k),top:localY(g.rise.y-31,k),width:44*k,height:48*k}}>
        <Svg width="100%" height="100%" viewBox="0 0 44 48"><Ellipse cx="22" cy="39" rx="20" ry="6" fill="none" stroke="#b3dbcf"/>
          <Path d="m9 34 6-5h14l6 5-3 6H12Z" fill="#b45338" stroke="#263f44" strokeWidth="2"/>
          <Path d="M14 30l4-23h8l4 23M15 8h14" stroke="#443d33" strokeWidth="2.5" fill="none"/>
          <Path d="M16 23q3-2 3-7t6 0q0 5 3 7Z" fill="#edbd61" stroke="#674c29"/><Circle cx="22" cy="25" r="2" fill="#ebbb6a"/>
        </Svg></View>}
      {id !== 'bell' && open && visible(g.rise) && <View testID={'bank-rise-'+id} style={{position:'absolute',left:localX(g.rise.x-35,k),top:localY(g.rise.y-15,k),width:70*k,height:30*k}}>
        <Svg width="100%" height="100%" viewBox="-35 -15 70 30"><Ellipse cx="0" cy="0" rx={21+3*Math.sin(time*3)} ry="9" fill="none" stroke="#e6f4ef" strokeDasharray="9 4"/>
          <Path d="M-15 1q4 -12 9 -4l-5 3zm17 -1q6 -13 12 -5l-6 3z" fill="#d6dacf" stroke="#638a99"/></Svg>
      </View>}
      {Array.from({length:id==='bell'?0:id==='gale'?15:8},(_,i) => {
        const y=g.gate-24-i*(id==='gale'?30:49), bank=banks(y), span=bank.right-bank.left-68;
        const wx=bank.left+12+((i*79+((time*sign*g.wind)%span)+span)%span);
        if (!visible({x:wx,y})) return null;
        return <View key={i} style={{position:'absolute',left:localX(wx,k),top:localY(y+Math.sin(time+i)*3,k),width:50*k,height:12*k}}>
          <Svg width="100%" height="100%" viewBox="0 0 50 12"><Path d="M1 7q9 3 16-3q8 5 15 0m2 1 10-2" fill="none" stroke={id==='gale'?'#f2faf2':'#a2c7ca'} strokeWidth={id==='gale'?2.3:1.3}/></Svg>
        </View>;
      })}
    </React.Fragment>;
  })}</>;
}
function DriftWater({ world, k, time }: { world: WorldFrame; k: number; time: number }) {
  const { fight, lastDrift } = world;
  const active = fight?.driftDay !== undefined && fight.target && fight.phase === 'cast';
  const trail = active && fight.target
    ? { start: fight.target, seconds: driftSeconds(fight) }
    : !fight && lastDrift && lastDrift.until > time ? lastDrift : null;
  const pulse = (time * 0.85) % 1;
  const left = reedRise.x - 180, top = reedRise.y - 200;
  let track = '';
  if (trail) {
    for (let i = 0; i <= 8; i++) {
      const p = driftFloat(trail.start, world.day, trail.seconds * i / 8);
      track += (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1);
    }
  }
  return (
    <View style={{ position: 'absolute', left: localX(left, k), top: localY(top, k),
      width: 360 * k, height: 400 * k }}>
      <Svg width="100%" height="100%" viewBox={`${left} ${top} 360 400`}>
        {trail && trail.seconds > 0 && <>
          <Path d={track} fill="none" stroke={active ? '#d0fff0' : '#ffde9a'}
            strokeWidth={2} strokeDasharray="3 4" opacity={0.85}/>
          <Circle cx={trail.start.x} cy={trail.start.y} r={4} stroke="#fff6cd" fill="none"/>
        </>}
        <Ellipse cx={reedRise.x} cy={reedRise.y} rx={8 + pulse * 16} ry={4 + pulse * 8}
          fill="none" stroke="#fff5cf" strokeWidth={1.8} opacity={1 - pulse * 0.8}/>
        {[-1, 1].map((side) => {
          const x = reedRise.x + side * (3 + 12 * pulse);
          const y = reedRise.y - Math.sin(pulse * Math.PI) * 7 + side * 2;
          return <Path key={side} transform={`translate(${x} ${y}) scale(${side} 1)`}
            d="M-3 0Q1-6 6-3Q5 1-2 2L-6 4l1-6z"
            fill="#fff3c4" stroke="#386c6b" strokeWidth={1} />;
        })}
      </Svg>
    </View>
  );
}
function Current({ k, time, marshDay }: { k: number; time: number; marshDay?: number }) {
  const marsh = marshDay !== undefined;
  const north = marsh ? estuaryGate + 12 : tide.north;
  const south = marsh ? seaEnds.south - 28 : tide.south;
  const speed = marsh ? (fallingTide(marshDay) ? -22 : 14) : 62;
  const span = south - north;
  let path = '';
  for (let i = 0; i < 23; i++) {
    const y = north + (((i * 47 + time * speed) % span) + span) % span,
      bank = banks(y);
    const x =
      bank.left + 18 + (((i * 83) % 100) / 100) * (bank.right - bank.left - 36);
    path += 'M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'q-3 8 2 18m-1 4 2 5';
  }
  const x = 80,
    y = north,
    w = 435,
    h = span + 28;
  return (
    <View
      style={{
        position: 'absolute',
        left: localX(x, k),
        top: localY(y, k),
        width: w * k,
        height: h * k,
      }}
    >
      <Svg width="100%" height="100%" viewBox={[x, y, w, h].join(' ')}>
        <Path
          d={path}
          fill="none"
          stroke="#e2fff0"
          strokeOpacity={0.52}
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}
export const Wake = memo(function Wake({
  world,
  k,
  tick,
  motor,
}: {
  world: WorldFrame;
  k: number;
  tick: number;
  motor: boolean;
}) {
  const { wake } = world;
  if (!wake.length) return null;
  // Bound the transparent drawing surface to the trail, even on Retina displays.
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  const paths = ['', '', ''];
  for (const p of wake) {
    const age = Math.max(0, tick / 24 - p.t);
    if (age > 1.45) continue;
    const cs = Math.cos(p.heading),
      sn = Math.sin(p.heading),
      spread = 9 + age * 12;
    const group = Math.min(2, Math.floor(age * 2));
    for (const side of [-1, 1]) {
      const x = p.x - sn * spread * side,
        y = p.y + cs * spread * side;
      x0 = Math.min(x0, x - 14);
      x1 = Math.max(x1, x + 14);
      y0 = Math.min(y0, y - 14);
      y1 = Math.max(y1, y + 14);
      paths[group] +=
        'M' +
        x.toFixed(1) +
        ' ' +
        y.toFixed(1) +
        'q' +
        (-5 * cs + sn * side * 4).toFixed(1) +
        ' ' +
        (-5 * sn - cs * side * 4).toFixed(1) +
        ' ' +
        (-9 * cs + sn * side * 5).toFixed(1) +
        ' ' +
        (-9 * sn - cs * side * 5).toFixed(1);
    }
  }
  if (!Number.isFinite(x0)) return null;
  const w = x1 - x0,
    h = y1 - y0;
  return (
    <View
      style={{
        position: 'absolute',
        left: localX(x0, k),
        top: localY(y0, k),
        width: w * k,
        height: h * k,
      }}
    >
      <Svg width="100%" height="100%" viewBox={[x0, y0, w, h].join(' ')}>
        {paths.map((d, i) =>
          d ? (
            <Path
              key={i}
              d={d}
              fill="none"
              stroke="#e1fff3"
              strokeWidth={motor ? 2 : 1.3}
              opacity={[0.72, 0.44, 0.19][i]}
            />
          ) : null,
        )}
      </Svg>
    </View>
  );
});
