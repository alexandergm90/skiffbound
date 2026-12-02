import React, { useContext, useEffect, useRef, useState } from 'react';
import { Image, Pressable, Text, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Image as SvgImage, Path, Rect, Use } from 'react-native-svg';
import { art } from './art';
import { fightLevel, fish, gearLevel } from './catalog';
import type { Save } from './campaign';
import { CatchReveal } from './CatchReveal';
import type { Cue } from './feedback';
import { flightTime, newFight, pull, setHook, step, STEP, type Fight } from './fight';
import { MarketButton, menu, paint } from './HarborMenu';
import { HarborMotionEnabled } from './HarborMotion';
import { u } from './ui';
import { premiumFor, type Bite } from './voyage';

const water = require('../assets/voyage/open-water.jpg');
const bow = require('../assets/voyage/bow.png');
const rod = require('../assets/voyage/rod.png');
const H = 270;
type Point = { x: number; y: number };
type Frame = {
  phase: Fight['phase'] | 'idle';
  clock: number; age: number; time: number;
  tension: number; distance: number;
  surge: boolean; warning: boolean; surgeAge: number;
};
const idle: Frame = { phase: 'idle', clock: 0, age: 0, time: 0, tension: 0, distance: 1, surge: false, warning: false, surgeAge: 9 };
const ended = (p: Frame['phase']) => p === 'landed' || p === 'escaped' || p === 'early' || p === 'missed' || p === 'drifted';

function PaintedRod({ tip, rodTip, bend }: { tip: Point; rodTip: Point; bend: number }) {
  // Sample the original quadratic shaft at its midpoint. The grip stays rigid
  // below tip, while each section above it flexes with the line tension.
  const middle = {
    x: tip.x * 0.25 + (tip.x - bend * 6) * 0.5 + rodTip.x * 0.25,
    y: tip.y * 0.25 + (tip.y - 30) * 0.5 + rodTip.y * 0.25,
  };
  const joints = [rodTip, middle, tip, { x: tip.x + 20, y: H + 6 }];
  return <G>
    <Defs>
      {/* In these texture coordinates the top guide is (0, 0), and the butt is at y=100. */}
      <SvgImage id="voyage-rod-art" href={rod} x={-5.4} y={-1.2} width={32} height={101.2} preserveAspectRatio="none" />
      <ClipPath id="voyage-rod-shaft"><Rect x={-6} y={-1.2} width={33} height={26.4} /></ClipPath>
      <ClipPath id="voyage-rod-grip"><Rect x={-6} y={0} width={33} height={50} /></ClipPath>
    </Defs>
    {[0, 25, 50].map((start, i) => {
      const from = joints[i], to = joints[i + 1], span = i === 2 ? 50 : 25;
      // Map the vertical axis of this strip precisely onto its two joints.
      const matrix = [1, 0, (to.x - from.x) / span, (to.y - from.y) / span, from.x, from.y];
      return <G key={start} transform={'matrix(' + matrix.join(' ') + ')'}>
        <G clipPath={i === 2 ? 'url(#voyage-rod-grip)' : 'url(#voyage-rod-shaft)'}>
          <Use href="#voyage-rod-art" y={-start} />
        </G>
      </G>;
    })}
  </G>;
}

/** The close-up fight for Far Banks stops: tap the water to cast, strike on the dip and play the fish to the boat. */
export function VoyageFight({ s, bite, leg, cue, onDone }: { s: Save; bite: Bite; leg: number; cue: (c: Cue) => void; onDone: (landed: boolean) => void }) {
  const motion = useContext(HarborMotionEnabled);
  const [w, setW] = useState(330);
  const [frame, setFrame] = useState<Frame>(idle);
  const [reeling, setReeling] = useState(false);
  const fight = useRef<Fight | null>(null);
  const held = useRef(false);
  const target = useRef<Point>({ x: 150, y: 90 });
  const surgeStart = useRef(-9);
  const tip: Point = { x: w * 0.8, y: H - 46 };
  const pattern = fish[bite.species].pattern;

  // One loop drives both the simulation and the decorative water, so nothing drifts out of step.
  useEffect(() => {
    let raf = 0, last = 0, acc = 0, clock = 0, finished = false, lastSurge = false;
    const tick = (now: number) => {
      const dt = Math.min(0.1, last ? (now - last) / 1000 : 0);
      last = now; clock += dt;
      const f = fight.current;
      if (f && !finished) {
        acc += dt;
        const before = f.phase;
        while (acc >= STEP) { step(f, held.current); acc -= STEP; }
        if (before !== 'bite' && f.phase === 'bite') cue('bite');
        if (ended(f.phase)) {
          finished = true;
          cue(f.phase === 'landed' ? 'land' : 'snap');
          if (f.phase !== 'landed') setTimeout(() => onDone(false), 1500);
        }
      }
      const p = f && f.phase === 'fight' ? pull(f) : { surge: false, warning: false };
      if (p.surge && !lastSurge) surgeStart.current = clock;
      lastSurge = p.surge;
      setFrame({
        phase: f?.phase ?? 'idle', clock, age: f?.age ?? 0, time: f?.time ?? 0,
        tension: f?.tension ?? 0, distance: f?.distance ?? 1,
        surge: p.surge, warning: !!p.warning, surgeAge: clock - surgeStart.current,
      });
      if (motion || (f && !finished)) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // The loop restarts when a cast begins.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [motion, frame.phase === 'idle']);

  function cast(at?: Point) {
    if (fight.current) return;
    target.current = at ?? { x: w * 0.42, y: H * 0.33 };
    const rig = fish[bite.species].rig;
    const f = newFight(1, 0, bite.species, bite.kg, false, fightLevel(gearLevel(s, 'reel')));
    if (rig && s.gear.includes(rig)) f.matchedRig = fightLevel(gearLevel(s, rig)) || undefined;
    if (s.salvage?.relics.includes('float')) f.glassFloat = true;
    if (s.salvage?.relics.includes('spool')) f.boneSpool = true;
    f.biteAt = 1.8 + ((bite.kg * 1000) % 13) / 10;
    fight.current = f;
    cue('cast');
    setFrame({ ...idle, phase: 'cast' });
  }
  function strike() {
    const f = fight.current;
    if (!f || (f.phase !== 'bite' && f.phase !== 'cast')) return;
    setHook(f);
    if ((f.phase as Fight['phase']) === 'fight') cue('hook');
  }
  function tapWater(e: GestureResponderEvent) {
    const { locationX: x, locationY: y } = e.nativeEvent;
    if (!fight.current) cast({ x: Math.max(30, Math.min(w - 30, x)), y: Math.max(36, Math.min(H * 0.55, y)) });
    else strike();
  }

  const { phase, clock } = frame;
  const t = target.current;
  const bob = motion ? Math.sin(clock * 2.4) * 1.6 : 0;
  // The cast flies in an arc from the rod tip to the float.
  const flight = Math.min(1, frame.age / flightTime);
  const flying = phase === 'cast' && flight < 1;
  const float: Point = flying
    ? { x: tip.x + (t.x - tip.x) * flight, y: tip.y + (t.y - tip.y) * flight - Math.sin(flight * Math.PI) * 70 }
    : { x: t.x, y: t.y + bob + (phase === 'bite' ? 6 : 0) };
  // Fight: the fish comes up the water toward the bow, swinging wider while it is far out.
  const sway = Math.sin(frame.time * 1.25) * w * 0.14 * frame.distance;
  const dart = frame.surge ? (pattern === 'dash' ? Math.sin(frame.time * 9) * 26 : Math.sin(frame.time * 4) * 14) : 0;
  const fishAt: Point = {
    x: Math.max(30, Math.min(w - 30, t.x + (tip.x - 40 - t.x) * (1 - frame.distance) + sway + dart)),
    y: t.y + (H - 70 - t.y) * (1 - frame.distance),
  };
  const leaping = phase === 'fight' && frame.surge && pattern === 'leap';
  const leap = leaping ? Math.sin(Math.min(1, frame.surgeAge / 0.9) * Math.PI) : 0;
  const lineEnd = phase === 'fight' ? { x: fishAt.x, y: fishAt.y - leap * 48 } : float;
  const slack = phase === 'fight' ? Math.max(0, 0.6 - frame.tension) * 60 : 24;
  const bend = phase === 'fight' ? Math.min(1, frame.tension * 1.15) : 0.1;
  const rodTip = { x: tip.x - bend * 22, y: tip.y - 54 + bend * 26 };
  const tensionColor = frame.tension > 0.76 ? '#cf6349' : frame.tension > 0.5 ? '#e5aa4e' : '#429b83';
  // On open water the line stays pale and only warms toward orange and red as it tightens.
  const lineColor = frame.tension > 0.76 ? '#ff8a66' : frame.tension > 0.5 ? '#ffd27a' : '#f7efd8';
  const landedCatch = phase === 'landed';
  const old = s.log[bite.species];
  const shownLog = { ...s.log, [bite.species]: { firstDay: old?.firstDay ?? s.day, firstKg: old?.firstKg ?? bite.kg,
    best: Math.max(old?.best ?? 0, bite.kg), count: (old?.count ?? 0) + 1 } };

  return <View style={[menu.paper, { gap: 8, padding: 8 }]}>
    <View accessible={!landedCatch} accessibilityRole={landedCatch ? undefined : 'button'}
      accessibilityLabel={!fight.current ? 'Tap the water to cast' : 'Set hook'} onAccessibilityTap={() => (!fight.current ? cast() : strike())}
      onStartShouldSetResponder={() => !landedCatch} onResponderGrant={tapWater}
      onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}
      style={{ height: H, borderRadius: 9, overflow: 'hidden', backgroundColor: '#1f6f78' }}>
      <Image source={water} resizeMode="repeat" style={{ position: 'absolute', left: -60, top: -60, width: w + 120, height: H + 120,
        transform: [{ translateX: motion ? Math.sin(clock * 0.16) * 24 : 0 }, { translateY: motion ? Math.sin(clock * 0.23) * 12 : 0 }] }} />
      <Svg width={w} height={H} style={{ position: 'absolute' }}>
        {/* Swell lines drift across the open water. */}
        {[0, 1, 2, 3, 4].map((i) => {
          const y = 30 + i * 46 + (motion ? Math.sin(clock * 0.8 + i) * 4 : 0);
          const x = ((motion ? clock * (10 + i * 3) : 0) + i * 70) % (w + 80) - 60;
          return <Path key={i} d={`M${x} ${y}q14 -5 28 0t28 0`} stroke="#d8f1ec" strokeOpacity={0.35} strokeWidth={2} fill="none" strokeLinecap="round" />;
        })}
        {/* Ripples around the float while it rests. */}
        {(phase === 'cast' && !flying || phase === 'bite') && [0, 1].map((i) => {
          const r = ((clock * 0.7 + i * 0.5) % 1);
          return <Ellipse key={i} cx={t.x} cy={t.y + 5} rx={6 + r * (phase === 'bite' ? 30 : 18)} ry={2 + r * (phase === 'bite' ? 9 : 6)}
            stroke="#f6f1df" strokeOpacity={(1 - r) * 0.8} strokeWidth={1.5} fill="none" />;
        })}
        {/* The fish shadow: closer and clearer as it comes to the boat. */}
        {phase === 'fight' && !leaping && (() => {
          const near = 1 - frame.distance, len = 16 + 16 * near, dir = Math.cos(frame.time * 1.25) >= 0 ? 1 : -1;
          return <G opacity={pattern === 'heavy' && frame.surge ? 0.45 : 0.8}>
            {/* A pale wake trails the fish whenever it runs. */}
            {frame.surge && <Path d={`M${fishAt.x - dir * len} ${fishAt.y}l${-dir * 22} -9M${fishAt.x - dir * len} ${fishAt.y}l${-dir * 22} 9`}
              stroke="#e9f6f1" strokeOpacity={0.7} strokeWidth={2} strokeLinecap="round" />}
            {/* On the deep blue open water a dark shape alone disappears, so the fish rides in a pale patch of churned water. */}
            <Ellipse cx={fishAt.x - dir * 4} cy={fishAt.y} rx={len + 14} ry={9 + 6 * near} fill="#8fd3d6" opacity={0.28} />
            <Ellipse cx={fishAt.x} cy={fishAt.y} rx={len} ry={4 + 5 * near} fill="#08262c" stroke="#bfe9e6" strokeOpacity={0.75} strokeWidth={1.4} />
            <Path d={`M${fishAt.x - dir * len * 0.9} ${fishAt.y}l${-dir * (7 + 6 * near)} ${-(5 + 3 * near)}v${2 * (5 + 3 * near)}z`} fill="#08262c"
              stroke="#bfe9e6" strokeOpacity={0.75} strokeWidth={1.4} strokeLinejoin="round" />
          </G>;
        })()}
        {/* Squid jet ink while running. */}
        {phase === 'fight' && frame.surge && pattern === 'jet' && [0, 1, 2].map((i) =>
          <Circle key={i} cx={fishAt.x - 10 - i * 12} cy={fishAt.y + (i % 2) * 6} r={7 + frame.surgeAge * 14 + i * 3} fill="#1b1a2c" opacity={Math.max(0, 0.45 - frame.surgeAge * 0.4)} />)}
        {/* Spray on every surge. */}
        {phase === 'fight' && frame.surgeAge < 0.7 && [-1, -0.4, 0.4, 1].map((d, i) =>
          <Circle key={i} cx={fishAt.x + d * 26 * frame.surgeAge * 2} cy={fishAt.y - leap * 40 - Math.sin(frame.surgeAge * 4.5) * 22 + 4}
            r={3} fill="#f6f1df" opacity={1 - frame.surgeAge / 0.7} />)}
        {/* Fishing line from the rod tip, sagging when slack and singing when tight. */}
        {phase !== 'idle' && !(ended(phase) && phase !== 'landed') && <Path
          d={`M${rodTip.x} ${rodTip.y} Q${(rodTip.x + lineEnd.x) / 2} ${(rodTip.y + lineEnd.y) / 2 + slack} ${lineEnd.x} ${lineEnd.y}`}
          stroke={phase === 'fight' ? lineColor : '#f7efd8'} strokeWidth={phase === 'fight' && frame.tension > 0.76 ? 2 : 1.3} fill="none" />}
        {/* A snapped line whips back toward the boat. */}
        {(phase === 'escaped') && <Path d={`M${rodTip.x} ${rodTip.y} q-30 40 -12 70`} stroke="#f7efd8" strokeWidth={1.3} fill="none" />}
        {/* The float, which pulls under on a bite. */}
        {(phase === 'cast' || phase === 'bite') && <G>
          <Ellipse cx={float.x} cy={float.y + 2} rx={phase === 'bite' ? 5 : 8} ry={phase === 'bite' ? 2 : 4} fill="#0b3036" opacity={0.25} />
          <Circle cx={float.x} cy={float.y - 3} r={phase === 'bite' ? 4.5 : 6.5} fill="#e2553d" stroke="#5b3b2a" strokeWidth={1.5} />
          {phase !== 'bite' && <Path d={`M${float.x - 6} ${float.y - 3}a6 6 0 0 0 12 0z`} fill="#fff3d6" />}
        </G>}
        {/* Bow and rod in the foreground. */}
        <SvgImage href={bow} x={0} y={H - 68} width={w} height={68} preserveAspectRatio="none" />
        <PaintedRod tip={tip} rodTip={rodTip} bend={bend} />
      </Svg>
      {/* Leaping fish clear the water during their jumps. */}
      {leaping && <Image source={art[bite.species]} resizeMode="contain" style={{ position: 'absolute', width: 96, height: 46,
        left: fishAt.x - 48, top: fishAt.y - 23 - leap * 48, transform: [{ rotate: (leap > 0.5 ? -18 : 14) + 'deg' }] }} />}
      {phase === 'idle' && <View pointerEvents="none" style={{ position: 'absolute', top: H * 0.38, left: 0, right: 0, alignItems: 'center' }}>
        <Text style={[menu.lettering, { color: paint.cream, fontSize: 18 }]}>Tap the water to cast</Text></View>}
      {phase === 'fight' && frame.warning && <View pointerEvents="none" style={{ position: 'absolute', left: fishAt.x - 9, top: fishAt.y - 44 }}>
        <Text style={[menu.lettering, { color: '#ffd87a', fontSize: 24 }]}>!</Text></View>}
      {ended(phase) && phase !== 'landed' && <View pointerEvents="none" style={{ position: 'absolute', top: H * 0.3, left: 0, right: 0, alignItems: 'center' }}>
        <Text style={[menu.lettering, { color: paint.cream, fontSize: 21 }]}>{phase === 'early' ? 'Struck too early' : phase === 'missed' ? 'Missed the bite' : phase === 'drifted' ? 'The float drifted off' : 'It threw the hook'}</Text></View>}
      {landedCatch && <View style={{ position: 'absolute', top: 8, left: 0, right: 0, alignItems: 'center' }}>
        <CatchReveal landing={{ fish: { id: 0, species: bite.species, kg: bite.kg, reserved: null }, best: !old || bite.kg > old.best,
          ...(old && bite.kg > old.best ? { previousBest: old.best } : {}) }} log={shownLog} motion={motion} dismiss={() => onDone(true)}>
          <Text style={menu.note}>{'+' + premiumFor(bite.species, leg) + ' coin far-water premium'}</Text>
        </CatchReveal></View>}
    </View>
    {phase === 'fight' ? <>
      <View style={u.spread}>
        <Text style={[u.small, frame.surge && { color: paint.red, fontWeight: 'bold' }]}>{frame.surge ? 'Ease off · strong pull' : frame.warning ? 'It is about to run…' : Math.round(frame.distance * 18) + ' m to the skiff'}</Text>
        <Text style={u.small}>{fish[bite.species].name}</Text>
      </View>
      <View accessibilityRole="progressbar" accessibilityLabel="Line tension" style={{ height: 10, borderRadius: 5, backgroundColor: '#d9c9a6', overflow: 'hidden' }}>
        <View style={{ height: 10, width: Math.round(frame.tension * 100) + '%', backgroundColor: tensionColor }} />
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Hold to reel"
        onPressIn={() => { held.current = true; setReeling(true); }} onPressOut={() => { held.current = false; setReeling(false); }}
        style={{ minHeight: 54, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: reeling ? '#926338' : paint.deep }}>
        <Text style={[menu.lettering, { color: paint.cream, fontSize: 19 }]}>{reeling ? 'Reeling · release to ease' : 'Hold to reel'}</Text>
      </Pressable>
    </> : phase === 'cast' || phase === 'bite' ? <>
      <Text style={[u.small, phase === 'bite' && { color: paint.red, fontWeight: 'bold' }]}>{phase === 'bite' ? 'The float dipped! Strike now.' : 'Watch the float'}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Set hook" onPressIn={strike} onPress={strike}
        style={{ minHeight: 54, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: phase === 'bite' ? '#c4533b' : paint.deep }}>
        <Text style={[menu.lettering, { color: paint.cream, fontSize: 19 }]}>Set hook</Text>
      </Pressable>
    </> : phase === 'landed' ? <MarketButton onPress={() => onDone(true)}>Stow in the hold</MarketButton>
      : phase === 'idle' ? <MarketButton minor onPress={() => cast()}>Cast</MarketButton> : null}
  </View>;
}
