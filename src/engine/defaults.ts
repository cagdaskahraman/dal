import type { AppState } from './types';

export function emptyState(): AppState {
  return {
    version: 1, profile: null, letter: '', slips: [], cravings: [], tiles: [], checkins: [],
    quests: {}, goals: [], attempts: [], seen: [], prep: [], letters: [], news: 0, theme: 'auto',
  };
}
