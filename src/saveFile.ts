import { enterBay, type Save } from './campaign.ts';

// Reads a stored save. Anything this build cannot use (cut-off JSON, a missing
// field, a save from a newer version) comes back as null instead of throwing, so
// the game can keep a copy and start fresh rather than crash on every launch.
export function parseSave(raw: string): Save | null {
  try {
    const data = JSON.parse(raw) as Save;
    if (!data || typeof data !== 'object' || data.version !== 1) return null;
    if (!Array.isArray(data.stock) || !Array.isArray(data.gear) || !data.log || typeof data.coins !== 'number') return null;
    return enterBay(data);
  } catch {
    return null;
  }
}
