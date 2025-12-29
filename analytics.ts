
import { DailyLog, Task, AppState } from '../types';

export const formatDate = (date: Date) => date.toISOString().split('T')[0];

export const getTodayStr = () => formatDate(new Date());

export const calculateStreak = (taskId: string, logs: DailyLog[]) => {
  const taskLogs = logs
    .filter(l => l.taskId === taskId)
    .sort((a, b) => b.date.localeCompare(a.date));
  
  let currentStreak = 0;
  let bestStreak = 0;
  let tempStreak = 0;

  const today = getTodayStr();
  const yesterday = formatDate(new Date(Date.now() - 86400000));

  // Verify if current streak is alive
  const lastLog = taskLogs[0];
  const isAlive = lastLog && (lastLog.date === today || lastLog.date === yesterday) && lastLog.isCompleted;

  for (let i = 0; i < taskLogs.length; i++) {
    if (taskLogs[i].isCompleted) {
      tempStreak++;
    } else {
      bestStreak = Math.max(bestStreak, tempStreak);
      tempStreak = 0;
    }
  }
  bestStreak = Math.max(bestStreak, tempStreak);
  
  // Current streak calculation
  let current = 0;
  for (let i = 0; i < taskLogs.length; i++) {
    if (taskLogs[i].isCompleted) {
      current++;
      // Check for gap
      if (i < taskLogs.length - 1) {
        const d1 = new Date(taskLogs[i].date);
        const d2 = new Date(taskLogs[i+1].date);
        const diff = (d1.getTime() - d2.getTime()) / (1000 * 3600 * 24);
        if (diff > 1) break; 
      }
    } else {
      break;
    }
  }

  return { current: isAlive ? current : 0, best: bestStreak };
};

export const calculateWeeklyScore = (state: AppState) => {
  const weekAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000);
  const weekLogs = state.logs.filter(l => new Date(l.date) >= weekAgo);
  
  if (weekLogs.length === 0) return 0;
  
  const completed = weekLogs.filter(l => l.isCompleted).length;
  return Math.round((completed / weekLogs.length) * 100);
};

export const getHeatmapData = (state: AppState, year: number = new Date().getFullYear()) => {
  const data: Record<string, number> = {};
  state.logs.forEach(log => {
    if (log.date.startsWith(year.toString()) && log.isCompleted) {
      data[log.date] = (data[log.date] || 0) + 1;
    }
  });
  return data;
};
