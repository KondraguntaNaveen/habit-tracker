
import React from 'react';
import { 
  Heart, BookOpen, Dumbbell, Wallet, 
  TrendingUp, Briefcase, Zap, Star, 
  Target, Calendar, Award 
} from 'lucide-react';
import { Category, Priority } from './types';

export const CATEGORIES: { value: Category; icon: React.ReactNode; color: string }[] = [
  { value: 'Health', icon: <Heart className="w-4 h-4" />, color: 'bg-rose-500' },
  { value: 'Study', icon: <BookOpen className="w-4 h-4" />, color: 'bg-indigo-500' },
  { value: 'Fitness', icon: <Dumbbell className="w-4 h-4" />, color: 'bg-emerald-500' },
  { value: 'Finance', icon: <Wallet className="w-4 h-4" />, color: 'bg-amber-500' },
  { value: 'Growth', icon: <TrendingUp className="w-4 h-4" />, color: 'bg-purple-500' },
  { value: 'Work', icon: <Briefcase className="w-4 h-4" />, color: 'bg-sky-500' },
  { value: 'Other', icon: <Zap className="w-4 h-4" />, color: 'bg-slate-500' },
];

export const PRIORITIES: { value: Priority; color: string }[] = [
  { value: 'Low', color: 'text-blue-500 bg-blue-50' },
  { value: 'Medium', color: 'text-orange-500 bg-orange-50' },
  { value: 'High', color: 'text-red-500 bg-red-50' },
];

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Home', icon: <Calendar className="w-6 h-6" /> },
  { id: 'tasks', label: 'Tasks', icon: <Zap className="w-6 h-6" /> },
  { id: 'stats', label: 'Stats', icon: <TrendingUp className="w-6 h-6" /> },
  { id: 'goals', label: 'Goals', icon: <Target className="w-6 h-6" /> },
  { id: 'profile', label: 'Profile', icon: <Award className="w-6 h-6" /> },
];
