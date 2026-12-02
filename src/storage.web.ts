export const read = () => localStorage.getItem('saltwater-days.v1');
export const write = (data: string) =>
  localStorage.setItem('saltwater-days.v1', data);
// A developer backup slot so the chapter-jump menu never loses a real save.
export const readBackup = () => localStorage.getItem('skiffbound.dev-backup');
export const writeBackup = (data: string | null) =>
  data === null ? localStorage.removeItem('skiffbound.dev-backup') : localStorage.setItem('skiffbound.dev-backup', data);
// A damaged or unreadable save is kept here before a new game starts.
export const keepDamaged = (data: string) => localStorage.setItem('skiffbound.damaged-save', data);
