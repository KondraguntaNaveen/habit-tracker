
import { AppState, Task, DailyLog, Goal, Badge } from '../types';

const STORAGE_KEY = 'ascend_2026_data';

export const loadState = (): AppState => {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to load state', e);
    }
  }
  return {
    tasks: [],
    logs: [],
    goals: [],
    badges: [],
  };
};

export const saveState = (state: AppState) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
};
