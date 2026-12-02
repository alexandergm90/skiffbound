import Storage from 'expo-sqlite/kv-store';
export const read = () => Storage.getItemSync('saltwater-days.v1');
export const write = (data: string) =>
  Storage.setItemSync('saltwater-days.v1', data);
// A developer backup slot so the chapter-jump menu never loses a real save.
export const readBackup = () => Storage.getItemSync('skiffbound.dev-backup');
export const writeBackup = (data: string | null) =>
  data === null ? Storage.removeItemSync('skiffbound.dev-backup') : Storage.setItemSync('skiffbound.dev-backup', data);
// A damaged or unreadable save is kept here before a new game starts.
export const keepDamaged = (data: string) => Storage.setItemSync('skiffbound.damaged-save', data);
