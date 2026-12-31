import { AppState } from '../types';

export function buildSeedState(): AppState {
  return {
    workers: [],
    attendance: {},
    advances: [],
    settings: {
      theme: 'dark',
      shiftHours: 8,
      defaultOtMultiplier: 1.5,
      siteName: '',
      currency: 'INR',
    },
  };
}
