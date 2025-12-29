
export type Priority = 'Low' | 'Medium' | 'High';

export type Frequency = 'Daily' | 'Weekly' | 'Custom';

export type Category = 'Health' | 'Study' | 'Fitness' | 'Finance' | 'Growth' | 'Work' | 'Other';

export interface Task {
  id: string;
  title: string;
  category: Category;
  priority: Priority;
  frequency: Frequency;
  customDays?: number[]; // 0-6 for Sun-Sat
  createdAt: number;
  isArchived: boolean;
}

export type MissedReason = 'Busy' | 'Forgot' | 'Lazy' | 'Health' | 'Other';

export interface DailyLog {
  date: string; // YYYY-MM-DD
  taskId: string;
  isCompleted: boolean;
  missedReason?: MissedReason;
}

export interface Goal {
  id: string;
  title: string;
  target: number;
  current: number;
  unit: string;
  year: number;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  earnedAt: number;
}

export interface AppState {
  tasks: Task[];
  logs: DailyLog[];
  goals: Goal[];
  badges: Badge[];
}
