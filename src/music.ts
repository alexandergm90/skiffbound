// Music tracks per scene. None ship yet: the game plays the sea and harbor ambience on its own.
// To add music, put the files in assets/music/ and list them here, for example:
//   harbor: require('../assets/music/harbor.m4a'),
//   sea: require('../assets/music/sea.m4a'),
// Tracks loop, so export them with a clean loop point. AAC (.m4a) at 128–160 kbps keeps the app small.
export type Scene = 'sea' | 'harbor';
export const tracks: Partial<Record<Scene, number>> = {};
