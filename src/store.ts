import { useSyncExternalStore } from 'react';
import { fresh, type Save } from './campaign';
import { parseSave } from './saveFile';
import { keepDamaged, read, write } from './storage';
let current: Save | undefined;
// Set when the stored save could not be read, or a write failed, so the game can tell the player.
let trouble: 'recovered' | 'unsaved' | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
function persist(s: Save) {
  try {
    write(JSON.stringify(s));
    if (trouble === 'unsaved') trouble = null;
  } catch {
    // Keep playing from memory; the next successful write saves everything.
    trouble = 'unsaved';
  }
}
function snapshot(): Save {
  if (!current) {
    let raw: string | null = null;
    try {
      raw = read();
    } catch {}
    const loaded = raw ? parseSave(raw) : null;
    if (raw && !loaded) {
      try {
        keepDamaged(raw);
      } catch {}
      trouble = 'recovered';
    }
    current = loaded ?? fresh();
    if (!loaded && raw) persist(current);
  }
  return current;
}
export function transact(change: (s: Save) => Save) {
  const old = snapshot(),
    next = change(old);
  if (next !== old) {
    current = next;
    persist(next);
    notify();
  }
  return next;
}
// Starts a new game after a crash, keeping the old save in the damaged slot.
export function startOver() {
  const old = current ? JSON.stringify(current) : (() => { try { return read(); } catch { return null; } })();
  if (old) try { keepDamaged(old); } catch {}
  current = fresh();
  persist(current);
  trouble = null;
  notify();
}
export const saveTrouble = () => (snapshot(), trouble);
/** The save as it stands now, outside React. */
export const latestSave = () => snapshot();
/** False while writes are failing, so a purchase is not marked done before its credit is on disk. */
export const savedToDisk = () => trouble !== 'unsaved';
export function dismissTrouble() {
  if (trouble === 'recovered') trouble = null;
  notify();
}
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
export const useSave = () =>
  useSyncExternalStore(subscribe, snapshot, snapshot);
export const useSaveTrouble = () =>
  useSyncExternalStore(subscribe, saveTrouble, saveTrouble);
