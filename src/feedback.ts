import { useEffect, useRef, useCallback, useState } from 'react';
import { AppState } from 'react-native';
import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
} from 'expo-audio';
import * as H from 'expo-haptics';
import { tracks, type Scene } from './music';
export type { Scene } from './music';

const clips = {
  bell: require('../assets/bell.wav'),
  knock: require('../assets/knock.wav'),
  cast: require('../assets/cast.wav'),
  bite: require('../assets/bite.wav'),
  hook: require('../assets/hook.wav'),
  land: require('../assets/land.wav'),
  snap: require('../assets/snap.wav'),
  coin: require('../assets/coin.wav'),
  fanfare: require('../assets/audio/fanfare.wav'),
  escape: require('../assets/audio/escape.wav'),
  creak: require('../assets/audio/creak.wav'),
  splash: require('../assets/audio/splash.wav'),
  tap: require('../assets/audio/tap.wav'),
};
export type Cue = keyof typeof clips;

/** Volumes from 0 to 1. Effects, the sea ambience and music each have their own. */
export interface Volumes { effects: number; ambience: number; music: number }
export const defaultVolumes: Volumes = { effects: 0.8, ambience: 0.6, music: 0.6 };

// Each clip's level relative to the others, so the new synthesized clips sit with the originals.
const level: Partial<Record<Cue, number>> = { fanfare: 0.45, escape: 0.45, creak: 0.6, splash: 0.4, tap: 0.35 };

type Haptic = () => Promise<void>;
const impact = (style: H.ImpactFeedbackStyle): Haptic => () => H.impactAsync(style);
const notice = (type: H.NotificationFeedbackType): Haptic => () => H.notificationAsync(type);
/** What each cue feels like: success and failure use the system notification patterns, taps use selection ticks. */
const touch: Record<Cue, Haptic> = {
  bell: impact(H.ImpactFeedbackStyle.Soft),
  knock: impact(H.ImpactFeedbackStyle.Light),
  cast: impact(H.ImpactFeedbackStyle.Light),
  bite: impact(H.ImpactFeedbackStyle.Medium),
  hook: impact(H.ImpactFeedbackStyle.Heavy),
  land: notice(H.NotificationFeedbackType.Success),
  snap: notice(H.NotificationFeedbackType.Error),
  escape: notice(H.NotificationFeedbackType.Warning),
  creak: impact(H.ImpactFeedbackStyle.Rigid),
  coin: () => H.selectionAsync(),
  fanfare: notice(H.NotificationFeedbackType.Success),
  splash: impact(H.ImpactFeedbackStyle.Light),
  tap: () => H.selectionAsync(),
};

export function useFeedback(sound: boolean, haptics: boolean, volumes: Volumes = defaultVolumes) {
  const prefs = useRef({ sound, haptics, volume: volumes.effects });
  prefs.current = { sound, haptics, volume: volumes.effects };
  const bank = useRef<Partial<Record<Cue, AudioPlayer>>>({});
  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
    for (const key of Object.keys(clips) as Cue[]) bank.current[key] = createAudioPlayer(clips[key]);
    return () => {
      Object.values(bank.current).forEach((p) => p.remove());
      bank.current = {};
    };
  }, []);
  return useCallback((key: Cue) => {
    const player = bank.current[key];
    const { sound: on, haptics: feel, volume } = prefs.current;
    if (on && volume > 0 && player) {
      player.volume = (level[key] ?? 0.5) * volume;
      void player
        .seekTo(0)
        .then(() => {
          if (bank.current[key] === player) player.play();
        })
        .catch(() => {});
    }
    if (feel) void touch[key]().catch(() => {});
  }, []);
}

/** A haptic tick without a sound, for continuous feedback such as a line nearing its limit. */
export function pulse(enabled: boolean, strength: 'light' | 'heavy' = 'light') {
  if (!enabled) return;
  void H.impactAsync(strength === 'heavy' ? H.ImpactFeedbackStyle.Heavy : H.ImpactFeedbackStyle.Light).catch(() => {});
}

const ambience: Record<Scene, number> = {
  sea: require('../assets/audio/sea.wav'),
  harbor: require('../assets/audio/harbor.wav'),
};
// Apply the preview's 14 dB wave reduction to the original in-game gain.
const waveGain = 0.7 * 10 ** (-14 / 20);

/**
 * Loops the sea or harbor ambience, and music when a track for the scene is listed in music.ts.
 * Both pause while the app is in the background and when game sounds are off.
 * Each scene keeps its own looping player. Swapping one player's source with replace() loses the loop flag on web
 * and may not resume on iOS, which made the ambience fall silent after docking or setting sail.
 */
export function useBackdrop(scene: Scene, sound: boolean, volumes: Volumes = defaultVolumes) {
  const players = useRef<Partial<Record<'ambience' | 'music', Partial<Record<Scene, AudioPlayer>>>>>({});
  const [active, setActive] = useState(AppState.currentState !== 'background');
  // What should be playing right now, read by the watchdog below.
  const wanted = useRef<{ player: AudioPlayer; volume: number }[]>([]);
  const player = (kind: 'ambience' | 'music', key: Scene, source: number) => {
    const bank = (players.current[kind] ??= {});
    if (!bank[key]) { bank[key] = createAudioPlayer(source); bank[key]!.loop = true; }
    return bank[key]!;
  };
  const ensure = useCallback(() => {
    // Never bring sound back while the app is in the background, even if a state update has not landed yet.
    if (AppState.currentState !== 'active') return;
    for (const { player: p, volume } of wanted.current) {
      try {
        p.volume = volume;
        if (!p.loop) p.loop = true;
        if (!p.playing) p.play();
      } catch {
        // Audio is a nicety: a device without output just stays quiet.
      }
    }
  }, []);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => setActive(state === 'active'));
    // A loop can still stop on its own: an audio interruption, or a browser that blocked playback until the first tap.
    const watchdog = setInterval(ensure, 3000);
    return () => {
      sub.remove();
      clearInterval(watchdog);
      for (const bank of Object.values(players.current)) for (const p of Object.values(bank ?? {})) p?.remove();
      players.current = {};
      wanted.current = [];
    };
  }, [ensure]);
  useEffect(() => {
    const want: { player: AudioPlayer; volume: number }[] = [];
    try {
      const track = tracks[scene];
      if (sound && active && volumes.ambience > 0) want.push({ player: player('ambience', scene, ambience[scene]), volume: volumes.ambience * waveGain });
      if (track && sound && active && volumes.music > 0) want.push({ player: player('music', scene, track), volume: volumes.music * 0.7 });
      // Pause everything else: the other scene's loop, and anything switched off.
      for (const bank of Object.values(players.current)) for (const p of Object.values(bank ?? {}))
        if (p && !want.some((w) => w.player === p) && p.playing) p.pause();
    } catch {
      // As above: no audio output, stay quiet.
    }
    wanted.current = want;
    ensure();
  }, [scene, sound, active, volumes.ambience, volumes.music, ensure]);
}
