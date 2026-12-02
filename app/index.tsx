import React, { useState } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { TitleScreen } from '../src/TitleScreen';
import { SafeStart } from '../src/SafeStart';

void SplashScreen.preventAutoHideAsync().catch(() => {});
function dismissSplash() {
  void SplashScreen.hideAsync().catch(() => {});
}

export default function Start() {
  const [started, setStarted] = useState(false);
  if (!started) return <TitleScreen ready={dismissSplash} start={() => { dismissSplash(); setStarted(true); }} />;
  const Game: typeof import('../src/Game').default = require('../src/Game').default;
  return <SafeStart><Game /></SafeStart>;
}
