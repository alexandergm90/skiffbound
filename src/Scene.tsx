import React, { memo, useLayoutEffect, useRef, useState } from 'react';
import { View, StyleSheet, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, G, Image as SvgImage, Path, Ellipse } from 'react-native-svg';
import { distance, driftFloat, kelpGate, viewWidth, worldPoint, type Boat, type Point } from './bay';
import { dipTime, driftSeconds, flightTime, hookedGrouper, pull, type Fight } from './fight';
import { terrainBounds as map } from './terrainBounds';
import type { WaterDay } from './seaFinds';
import type { BaitChase } from './baitwell';
import { fish, gearLevel } from './catalog';
import { art } from './art';
import { ribbonBeat } from './ribbon';
import { bankFloat } from './offshore';
import { castingWater, type Passage } from './pilings';
import { shrimpPosition } from './oyster';
import { wakeApproach } from './needle';
import { bowRun, type ShoalTrack } from './longfin';
import { TunaShadow } from './TunaShadow';
import { RibbonShark } from './RibbonArt';
import { LockerSprite } from './HarborMenu';
import { Coast, HarborBuildings, KelpBoom, Wake, Skiff, WaterLife, localX, localY } from './BayLayers';
import { HarborDecor } from './TrimmingsArt';
import type { Save } from './campaign';
import type { Gear } from './catalog';
import { moveLayer } from './moveLayer';
export interface Stick {
  origin: Point;
  offset: Point;
}
export interface WorldFrame {
  ferrySign?:import('./ferrySign').FerrySign;
  panelLine?:{age:number;reel:number;cast:Point};
  arrowAwashAt?:number;
  bellSite?:import('./shed').Site;
  harborRingAt?:number;
  lantern:boolean;
  lampRun?:Passage;
  skipDraw?:Point;
  raceSeconds:number;
  raceMotor:boolean;
  raceCharted:boolean;
  tideClockFitted:boolean;
  flatsCharted: boolean;
  poling: boolean;
  poleDrag?: Point;
  sandAt?: number;
  permitReturnsAt?: number;
  channelCharted: boolean;
  channelTide: number;
  timeAtDiscovery?: number;
  track?: ShoalTrack;
  shoalSeconds: number;
  reefCharted: boolean;
  surveying?: boolean;
  readings?: number[];
  offshoreDepth: number;
  /** Kelp Reach is open: the map pack is owned and Bell Buoy Drop charted. */
  kelpOpen?: boolean;
  chase: BaitChase | null;
  ribbonAvailable: boolean;
  ribbonPlaque: boolean;
  ribbonSeconds: number;
  spookedPass?: number;
  waterDay: WaterDay;
  lastDrift?: { start: Point; seconds: number; until: number };
  day: number;
  estuaryOpen: boolean;
  wreckAvailable: boolean;
  runSeconds: number | null;
  boat: Boat;
  camera: Point;
  time: number;
  fight: Fight | null;
  wake: (Point & { t: number; heading: number })[];
  stick: Stick | null;
  paused: boolean;
  mooring: boolean;
}
export interface SeaInput {
  down: () => void;
  move: (x: number, y: number) => void;
  end: () => void;
  skip:(draw:Point)=>void;
  stroke: (dx: number, dy: number) => void;
  tap: (p: Point) => void;
}
type Props = {
  world: WorldFrame;
  gear: Gear[];
  harbor: Save['harbor'];
  /** Pennant and harbor decorations. */
  trimmings?: Save['trimmings'];
  /** Upgrade levels, so the skiff shows its repainted motor and extra chests. */
  tune?: Save['tune'];
  /** Comma-separated buildings ready to rebuild, flagged on the map. */
  ready?: string;
  motion: boolean;
  locker:boolean;
  advance: (dt: number) => void;
  input: SeaInput;
};
export const BayScene = memo(function BayScene({
  world,
  gear,
  harbor,
  trimmings,
  tune,
  ready,
  motion,
  locker,
  advance,
  input,
}: Props) {
  const [size, setSize] = useState({ width: 375, height: 740 }),
    [, paint] = useState(0);
  const api = useRef({ advance, input });
  api.current = { advance, input };
  const gesture = useRef<{ start: Point; page: Point; drag: boolean; casting:boolean } | null>(
    null,
  );
  const { camera, time } = world;
  const k = size.width / viewWidth,
    h = size.height / k;
  const coastRef = useRef<React.ComponentRef<typeof View>>(null),
    waterRef = useRef<React.ComponentRef<typeof View>>(null),
    boatRef = useRef<React.ComponentRef<typeof View>>(null);
  useLayoutEffect(() => {
    let token = 0,
      last = 0,
      lastPaint = -1;
    let oldX = NaN,
      oldY = NaN,
      oldBoatX = NaN,
      oldBoatY = NaN,
      oldAngle = NaN;
    function place() {
      const x = (map.left - camera.x + viewWidth / 2) * k,
        y = (map.top - camera.y + h * 0.52) * k;
      if (x !== oldX || y !== oldY) {
        moveLayer(coastRef.current, x, y);
        moveLayer(waterRef.current, x, y);
        oldX = x;
        oldY = y;
      }
      const b = world.boat;
      if (b.x !== oldBoatX || b.y !== oldBoatY || b.heading !== oldAngle) {
        moveLayer(
          boatRef.current,
          localX(b.x - 40, k),
          localY(b.y - 18, k),
          b.heading,
        );
        oldBoatX = b.x;
        oldBoatY = b.y;
        oldAngle = b.heading;
      }
    }
    function tick(now: number) {
      if (!world.paused) {
        api.current.advance(last ? Math.min(0.12, (now - last) / 1000) : 0);
        place();
        const effectsFrame = Math.floor(world.time * (world.fight ? 30 : 20));
        if (effectsFrame !== lastPaint) {
          lastPaint = effectsFrame;
          paint((n) => n + 1);
        }
      } else {
        gesture.current = null;
        world.stick = null;
      }
      last = now;
      token = requestAnimationFrame(tick);
    }
    place();
    token = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(token);
  }, [world, camera, k, h]);
  // While a fish is on, the view leans in on the skiff and jolts when the fish runs.
  // Fights steered by dragging the water (bluefin, skipped snook) stay at full view so drags map straight to the water.
  const zoom = useRef(1);
  const fighting = world.fight?.phase === 'fight' && !world.fight.bluefin && !world.fight.skip;
  zoom.current += ((fighting && motion ? fightZoom : 1) - zoom.current) * 0.14;
  if (Math.abs(zoom.current - 1) < 0.003) zoom.current = 1;
  const running = fighting && motion && world.fight ? pull(world.fight).surge : false;
  const pivot = {
    x: (world.boat.x - camera.x + viewWidth / 2) * k,
    y: (world.boat.y - camera.y + h * 0.52) * k,
  };
  const lean = zoom.current === 1 && !running ? undefined : [
    { translateX: (pivot.x - size.width / 2) * (1 - zoom.current) + (running ? Math.sin(time * 55) * 1.8 : 0) },
    { translateY: (pivot.y - size.height / 2) * (1 - zoom.current) + (running ? Math.cos(time * 47) * 1.4 : 0) },
    { scale: zoom.current },
  ];
  const plane = {
    position: 'absolute' as const,
    left: 0,
    top: 0,
    width: map.width * k,
    height: map.stripHeight * map.strips * k,
  };
  const motor = gear.includes('motor');
  const top = camera.y - h * 0.52 - map.top;
  const blocked = world.paused || world.mooring || !!world.panelLine;
  const updateDrag = (e: GestureResponderEvent) => {
    const g = gesture.current;
    if (!g || blocked || (world.fight && !((world.fight.bluefin || world.fight.skip && world.fight.skip.clear<1) && world.fight.phase==='fight'))) return;
    const dx = e.nativeEvent.pageX - g.page.x,
      dy = e.nativeEvent.pageY - g.page.y,
      len = Math.hypot(dx, dy);
    if (len < 7 && !g.drag) return;
    g.drag = true;
    if (g.casting) { world.skipDraw={x:dx/k,y:dy/k}; return; }
    const radius = 34,
      factor = 1 / Math.max(radius, len);
    if (world.poling && !world.fight) {
      world.poleDrag = {x:dx/k,y:dy/k};
      return;
    }
    world.stick = {
      origin: g.start,
      offset: { x: dx * factor * radius, y: dy * factor * radius },
    };
    api.current.input.move(dx * factor, dy * factor);
  };
  return (
    <View
      testID="bay-world"
      style={{ flex: 1, backgroundColor: '#e8c58d', overflow: 'hidden' }}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (width && height) setSize({ width, height });
      }}
    >
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, lean && { transform: lean }]}>
      <View
        ref={coastRef}
        testID="bay-terrain"
        pointerEvents="none"
        collapsable={false}
        style={plane}
      >
        <Coast
          k={k}
          first={Math.floor((top - 190) / map.stripHeight)}
          last={Math.floor((top + h + 190) / map.stripHeight)}
        />
        {camera.y + h * 0.48 > 1540 && camera.y - h * 0.52 < 2010 &&
          <>
            <HarborBuildings k={k} harbor={harbor} ready={ready} time={motion ? time : 0} />
            <HarborDecor k={k} decor={trimmings?.decor ?? []} time={motion ? time : 0} />
          </>}
        {(!world.kelpOpen || world.offshoreDepth < 3) && camera.y + h * 0.48 > kelpGate - 30 && camera.y - h * 0.52 < kelpGate + 30 &&
          <KelpBoom k={k} time={motion ? time : 0} />}
      </View>
      <View
        ref={waterRef}
        pointerEvents="none"
        collapsable={false}
        style={plane}
      >
        <WaterLife world={world} k={k} h={h} tick={Math.floor(time * 20)} />
        <Wake world={world} k={k} tick={Math.floor(time * 24)} motor={motor} />
        <View
          ref={boatRef}
          testID="player-skiff"
          collapsable={false}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: 80 * k,
            height: 36 * k,
          }}
        >
          <Skiff k={k} motor={world.poling ? 0 : gearLevel({ gear, tune }, 'motor')} cooler={gearLevel({ gear, tune }, 'cooler')} pennant={trimmings?.flying} />
          {locker && <View pointerEvents="none" style={{position:'absolute',left:47*k,top:13*k}}><LockerSprite size={12*k}/></View>}
        </View>
        {world.fight && <Tackle world={world} f={world.fight} k={k} />}
      </View>
      </View>
      <View
        style={StyleSheet.absoluteFill}
        testID="sailing-water"
        accessible
        accessibilityLabel={world.lampRun?.leg===2 ? 'Drag back from the skiff and release to skip. Drag elsewhere to steer. After hooking a snook, drag water toward the skiff to pull it clear.' : world.poling ? "Swipe opposite your course to push the skiff. Tap ahead of a tailing permit to cast a crab." : "Drag to steer. Tap a nearby school to cast. At the reeds, cast upstream. In the Outer Banks, cast upwind of the foam."}
        onStartShouldSetResponder={() => !blocked}
        onResponderGrant={(e) => {
          if (blocked) return;
          const n = e.nativeEvent;
          const start=worldPoint(n.locationX,n.locationY,size.width,size.height,camera);
          const casting=!world.fight && world.lampRun?.leg===2 && castingWater(world.boat) && distance(start,world.boat)<39;
          if(casting) { world.skipDraw={x:0,y:0}; world.boat.vx=world.boat.vy=0; }
          gesture.current = {
            casting,
            start: { x: n.locationX, y: n.locationY },
            page: { x: n.pageX, y: n.pageY },
            drag: false,
          };
          api.current.input.down();
        }}
        onResponderMove={updateDrag}
        onResponderRelease={(e) => {
          const g = gesture.current;
          if (!g) return;
          const dx = e.nativeEvent.pageX - g.page.x,
            dy = e.nativeEvent.pageY - g.page.y;
          gesture.current = null;
          world.stick = null;
          world.poleDrag = undefined;
          world.skipDraw=undefined;
          api.current.input.end();
          if (g.casting && !blocked && Math.hypot(dx,dy)>=9) { api.current.input.skip({x:dx/k,y:dy/k}); return; }
          if (!blocked && world.poling && !world.fight && Math.hypot(dx,dy)>=9) api.current.input.stroke(dx/k,dy/k);
          if (!g.drag && Math.hypot(dx, dy) < 7 && !blocked)
            api.current.input.tap(
              worldPoint(
                g.start.x + dx,
                g.start.y + dy,
                size.width,
                size.height,
                camera,
              ),
            );
        }}
        onResponderTerminate={() => {
          gesture.current = null;
          world.skipDraw=undefined;
          world.poleDrag = undefined;
          world.stick = null;
          api.current.input.end();
        }}
      />
      {world.stick && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            width: 78,
            height: 78,
            borderRadius: 40,
            borderWidth: 2,
            borderColor: '#effbeaab',
            backgroundColor: '#19798466',
            left: world.stick.origin.x - 39,
            top: world.stick.origin.y - 39,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: 16,
              backgroundColor: '#edf7e4cc',
              transform: [
                { translateX: world.stick.offset.x },
                { translateY: world.stick.offset.y },
              ],
            }}
          />
        </View>
      )}
    </View>
  );
});

const fightZoom = 1.3;
const lineColor = (t: number) => (t > 0.76 ? '#ff8a66' : t > 0.5 ? '#ffd27a' : '#fff7d9');

/** The hooked fish under the surface: a dark shape that pulls away from the skiff, thrashes when it runs and leaps if it can. */
function HookedFish({ f, at, away, time, surging, warning, lifted }: {
  f: Fight; at: Point; away: number; time: number; surging: boolean; warning: boolean; lifted: number;
}) {
  // Drawn larger than life so the fight reads at phone size: a sardine is about the skiff's beam, a shark half its length.
  const len = 14 + 12 * Math.log10(1 + f.kg);
  // It swims away from the boat, swinging side to side, and darts harder while it runs.
  const heading = away + Math.sin(f.time * (surging ? 6 : 1.7)) * (surging ? 0.55 : 0.35);
  const wag = Math.sin(f.time * (surging ? 24 : 9)) * (surging ? 0.6 : 0.3);
  const deg = (heading * 180) / Math.PI;
  const water = { x: at.x, y: at.y + lifted };
  // Splash rings spread from the fish every half second, faster while it runs.
  const rings = [0, 1].map((i) => ((f.time * (surging ? 2.4 : 1.2) + i * 0.5) % 1));
  // Spray thrown up on a run.
  const spray = surging ? [0, 1, 2, 3, 4].map((i) => {
    const t = (time * 2.2 + i * 0.21) % 1, side = i % 2 ? 1 : -1;
    return { x: water.x + side * (3 + 9 * t) + Math.cos(heading) * 3, y: water.y - 10 * Math.sin(t * Math.PI) + 2, o: 1 - t };
  }) : [];
  const body = <G transform={`translate(${water.x} ${water.y}) rotate(${deg})`}>
    {/* Wake behind the fish while it runs. */}
    {surging && <Path d={`M${-len * 0.8} 0l${-len} ${-len * 0.45}M${-len * 0.8} 0l${-len} ${len * 0.45}`}
      stroke="#eefaf2" strokeOpacity={0.75} strokeWidth={1.4} strokeLinecap="round" />}
    <G opacity={0.8}>
      <G transform={`translate(${-len * 0.5} 0) rotate(${(wag * 180) / Math.PI})`}>
        <Path d={`M0 0l${-len * 0.34} ${-len * 0.24}q${len * 0.08} ${len * 0.24} 0 ${len * 0.48}z`} fill="#0a3036" stroke="#c9eee6" strokeWidth={0.9} strokeLinejoin="round" />
      </G>
      <Path d={`M${len * 0.62} 0Q${len * 0.4} ${-len * 0.26} ${-len * 0.1} ${-len * 0.2}Q${-len * 0.5} ${-len * 0.12} ${-len * 0.55} 0Q${-len * 0.5} ${len * 0.12} ${-len * 0.1} ${len * 0.2}Q${len * 0.4} ${len * 0.26} ${len * 0.62} 0Z`}
        fill="#0a3036" stroke="#c9eee6" strokeWidth={0.9} />
      <Path d={`M${len * 0.05} ${-len * 0.19}l${-len * 0.22} ${-len * 0.13}l${-len * 0.05} ${len * 0.12}z`} fill="#0a3036" />
    </G>
  </G>;
  return <G>
    {rings.map((r, i) => <Ellipse key={i} cx={water.x} cy={water.y} rx={len * (0.5 + r * 1.1)} ry={len * (0.22 + r * 0.45)}
      fill="none" stroke="#f4fbf1" strokeOpacity={(1 - r) * (surging ? 0.85 : 0.45)} strokeWidth={1.2} />)}
    {lifted > 4
      ? <>
        {/* Clear of the water: its shadow stays below while the painted fish jumps. */}
        <Ellipse cx={water.x} cy={water.y} rx={len * 0.55} ry={len * 0.16} fill="#0c3b41" opacity={0.3} />
        <G transform={`translate(${at.x} ${at.y - lifted * 0.6}) rotate(${Math.cos(away) < 0 ? 180 + deg - 25 : deg - 25})`}>
          <SvgImage href={art[f.species]} x={-len * 1.1} y={-len * 0.45} width={len * 2.2} height={len * 0.9}
            transform={Math.cos(away) < 0 ? 'scale(-1 1)' : undefined} preserveAspectRatio="xMidYMid meet" />
        </G>
      </>
      : body}
    {spray.map((p, i) => <Circle key={i} cx={p.x} cy={p.y} r={1.4} fill="#fffaf0" opacity={p.o} />)}
    {warning && <Path d={`M${water.x + 0.5} ${water.y - len - 8}v6`} stroke="#ffe6ac" strokeWidth={2.4} strokeLinecap="round"
      opacity={0.6 + 0.4 * Math.cos(f.time * 14)} />}
  </G>;
}

function Tackle({ world, f, k }: { world: WorldFrame; f: Fight; k: number }) {
  const { boat: b, time } = world;
  const cs = Math.cos(b.heading),
    sn = Math.sin(b.heading);
  const pullState = f.phase === 'fight' ? pull(f) : null;
  const surging = pullState?.surge;
  const hooked = f.wreckGrouper && f.phase === 'fight' ? hookedGrouper(f, b) : null;
  const rodBase = { x: b.x + cs * 4 + sn * 3, y: b.y + sn * 4 - cs * 3 };
  const drifting = f.bank && f.target ? bankFloat(f.target, f.bank.ground, f.bank.day, driftSeconds(f))
    : f.driftDay !== undefined && f.target
    ? driftFloat(f.target, f.driftDay, driftSeconds(f)) : null;
  const shrimp = f.shrimp && shrimpPosition(f.shrimp);
  const skip=f.skip;
  const skipDest=skip && {
    x:skip.end.x+(skip.from.x-skip.end.x)*skip.clear*.46+(f.phase==='bite'?Math.sin((f.age-dipTime(f))*6)*5:0),
    y:skip.end.y+(skip.from.y-skip.end.y)*skip.clear*.46,
  };
  const dest = skipDest ?? hooked ?? shrimp ?? drifting ?? f.target ?? { x: b.x + 55, y: b.y - 30 },
    d = Math.max(1, distance(b, dest));
  const ux = (dest.x - b.x) / d,
    uy = (dest.y - b.y) / d,
    tension = f?.tension ?? 0;
  const biteAge = f.age - dipTime(f);
  const run = f.bluefin && f.phase==='fight' ? bowRun(f.time,f.bluefin) : null;
  const jigKnock = f.jig && f.phase === 'bite' && biteAge < .52
    ? Math.max(0, Math.sin(2 * Math.PI * biteAge / .26)) * 7 : 0;
  const tip = {
    x: rodBase.x + ux * (24 + tension * 6),
    y: rodBase.y + uy * 24 - 11 + tension * 10 + jigKnock,
  };
  const flight = f ? Math.min(1, f.age / flightTime) : 1,
    far = f?.distance ?? 1;
  const bob = {
    x:
      tip.x + (b.x + ux * 26 + (dest.x - b.x - ux * 26) * far - tip.x) * flight,
    y:
      tip.y +
      (b.y + uy * 26 + (dest.y - b.y - uy * 26) * far - tip.y) * flight -
      105 * flight * (1 - flight) +
      Math.sin(time * 4) * 0.9,
  };
  if(skip && f.phase==='cast') {
    const t=Math.min(1,f.age/1.05);
    bob.x=skip.from.x+(skip.end.x-skip.from.x)*t;
    bob.y=skip.from.y+(skip.end.y-skip.from.y)*t-11*Math.abs(Math.sin(t*3*Math.PI))*(1-t);
  }
  if (f.crab && f.phase === 'bite') {
    const slide = Math.min(1,(f.age-dipTime(f))/.65)*18;
    bob.x -= uy*slide;
    bob.y += ux*slide;
  }
  if (f.retrieve) {
    const travel = f.retrieve.travel;
    bob.x += (b.x - bob.x) * travel;
    bob.y += (b.y - bob.y) * travel;
  }
  let tunaAngle=0;
  if (run && f.bluefin) {
    const angle=f.bluefin.base + (run.run ? run.target : run.warning ? run.target*(f.time%9-2) : .22*Math.sin(f.time*2));
    const reach=26+48*f.distance;
    bob.x=b.x+reach*Math.cos(angle);
    bob.y=b.y+reach*Math.sin(angle);
    tip.x=rodBase.x+22*cs;
    tip.y=rodBase.y+22*sn-6;
    tunaAngle=angle*180/Math.PI+90*run.side;
  }
  const sub =
    f?.phase === 'bite'
      ? Math.min(1, Math.max(0, (f.age - dipTime(f)) * 9))
      : 0;
  const action = surging && fish[f.species].pattern;
  const approach = f.retrieve ? wakeApproach(f.retrieve) : 0;
  const beat = f.ribbon === 'lead' && f.phase === 'fight' ? ribbonBeat(f.time) : null;
  if (beat === 'first' || beat === 'second') {
    const start = beat === 'first' ? 2.4 : 4.35;
    bob.y -= 19 * Math.sin(Math.PI * (f.time - start) / (beat === 'first' ? 0.95 : 1));
  } else if (!beat && action === 'leap') bob.y -= 10 * Math.abs(Math.sin(f.time * 5));
  if (hooked) {
    bob.x = hooked.x;
    bob.y = hooked.y;
  }
  const bow = f.shrimp && f.phase==='cast' ? Math.min(23,f.shrimp.feed*17) : hooked ? 20 * (1 - tension) ** 2 : 0;
  // A generic hooked fish is drawn in the water. Bluefin, Ribbon and skipped snook have their own art.
  const fishOn = f.phase === 'fight' && !run && !beat && !skip;
  const radius = f.skip ? 142 : drifting ? 220 : f.wreckGrouper ? 160 : 115;
  const x = b.x - radius, y = b.y - radius;
  return (
    <View
      style={{
        position: 'absolute',
        left: localX(x, k),
        top: localY(y, k),
        width: radius * 2 * k,
        height: radius * 2 * k,
      }}
    >
      <Svg width="100%" height="100%" viewBox={[x, y, radius * 2, radius * 2].join(' ')}>
        <Path
          d={`M${rodBase.x} ${rodBase.y} Q${rodBase.x + ux * 14} ${rodBase.y + uy * 14 - 16} ${tip.x} ${tip.y}`}
          fill="none"
          stroke={f.reel ? '#e2b554' : '#584d38'}
          strokeWidth={2}
        />
        <Path
          d={run?.run && !run.aligned ? `M${tip.x} ${tip.y}L${b.x+cs*12-sn*8*run.side} ${b.y+sn*12+cs*8*run.side}L${bob.x} ${bob.y}` :
            `M${tip.x} ${tip.y} Q${(tip.x + bob.x) / 2 - uy * bow} ${(tip.y + bob.y) / 2 + 4 - tension * 4 + ux * bow} ${bob.x} ${bob.y}`}
          stroke={run?.run && !run.aligned ? '#ff9466' : f.phase === 'fight' ? lineColor(tension) : '#fff7d9'}
          strokeWidth={f.phase === 'fight' && tension > 0.76 ? 2 : 1.3}
          fill="none"
        />
        {fishOn && <HookedFish f={f} at={bob} away={Math.atan2(uy, ux)} time={time} surging={!!surging}
          warning={!!pullState?.warning} lifted={action === 'leap' ? 10 * Math.abs(Math.sin(f.time * 5)) : 0} />}
        {hooked && pullState?.warning && (
          <Path
            d={`M${bob.x - 18} ${bob.y - 3}q-6 4-1 9m37-11q6 4 2 9`}
            fill="none"
            stroke="#ffe6ac"
            strokeWidth={2}
            opacity={0.7 + 0.3 * Math.cos(f.time * 12)}
          />
        )}
        <Ellipse
          cx={bob.x}
          cy={bob.y + 1}
          rx={8 + Math.sin(time * 5) * 2 + (surging ? 5 : 0)}
          ry={4}
          stroke="#e8fff0"
          fill="none"
        />
        {action === 'jet' && <Ellipse cx={bob.x + 4} cy={bob.y + 3}
          rx={9 + Math.sin(time * 8) * 3} ry={5} fill="#483651" opacity={0.65} />}
        {beat && (beat === 'tail'
          ? <Path d="M0 0 Q-5 -4 -17 -23 L-13 -14 L-15 -14 Q-9 -4 -5 1Z" transform={'translate(' + bob.x + ' ' + bob.y + ')'}
              fill="#476578" stroke="#d6e4da" strokeWidth="1.2" />
          : <RibbonShark transform={'translate(' + bob.x + ' ' + bob.y + ') rotate(' +
              (beat === 'first' || beat === 'second' ? -26 : 0) + ') scale(.72)'} faded={beat === 'glide' || beat === 'open'} />)}
        {f.retrieve && (f.phase === 'cast' || f.phase === 'bite') && <>
          <Path d={`M${bob.x-3} ${bob.y+1}l6 -3`} stroke="#ffd388" strokeWidth="3"/>
          {approach > 0 && <Path
            transform={`translate(${bob.x} ${bob.y}) rotate(${Math.atan2(uy,ux)*180/Math.PI}) translate(${f.phase==='bite'?3:25-20*approach} 0)`}
            d="M18 -8Q5 -6 0 0Q6 6 18 8M25 -10Q12 -9 7 -5M25 10Q12 9 7 5"
            fill="none" stroke={f.phase==='bite'?'#ffd785':'#ddf6e9'} strokeWidth="2"/>}
        </>}
        {run && <TunaShadow transform={`translate(${bob.x} ${bob.y}) rotate(${tunaAngle})`} />}
        {skip && <>
          {f.phase==='cast' && [1,2,3].map(i=>{
            const age=f.age-i*.35;
            return age>=0 && age<.58 && <Ellipse key={i} cx={skip.from.x+(skip.end.x-skip.from.x)*i/3} cy={skip.from.y+(skip.end.y-skip.from.y)*i/3}
              rx={3+age*15} ry={1.7+age*5} fill="none" stroke="#f4eac8" opacity={1-age/.58}/>;
          })}
          {f.phase==='fight' && <Path d={`M${bob.x-9} ${bob.y}q5 -5 17 -1l-1 2q-7 3 -14 1l-4 2Z`} fill="#b8c5a0" stroke="#5e6957"/>}
          <Path d={`M${bob.x-2} ${bob.y+1}l5 -2`} stroke="#ffd28d" strokeWidth="2.5"/>
        </>}
        {f.shrimp && <>
          <Path d={`M${bob.x-4} ${bob.y+1}q0 -6 6 -4q5 3 0 5l-1 -2m3 -2 4 -2`} stroke="#80503b" strokeWidth="1.2" fill="#ffb58d"/>
          {f.shrimp.result==='take' && f.phase!=='fight' && <Path d={`M${bob.x-10} ${bob.y+3}q6 -8 17 -3q-6 7 -15 5l-4 2Z`} fill="#d18955" stroke="#fff1b9"/>}
        </>}
        {f.crab && <Path d={`M${bob.x-3} ${bob.y+1}q1 -5 6 -2l2 -2m-8 3 -2 -2m2 3 -2 1m7 -1 2 1`} stroke="#8e583c" strokeWidth="1.6" fill="#d79b68"/>}
        {!skip && !f.shrimp && !f.crab && !f.jig && !f.retrieve && !run && !fishOn && <><Ellipse
          cx={bob.x}
          cy={bob.y - 1 + sub * 3}
          rx={3.4}
          ry={5.2 - sub * 3.4}
          fill="#fff3d4"
        />
        <Ellipse
          cx={bob.x}
          cy={bob.y - 3.5 + sub * 5}
          rx={3.2}
          ry={3.2 - sub * 2.1}
          fill="#e55738"
        /></>}
        {(surging || sub > 0) && (
          <Path
            d={`M${bob.x - 6} ${bob.y}l-5-5m16 3 4-6m-10 2 1-5`}
            stroke="#fff6d9"
            fill="none"
            strokeWidth={1.5}
          />
        )}
      </Svg>
    </View>
  );
}
