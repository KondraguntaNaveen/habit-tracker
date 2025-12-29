
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Circle, 
  BarChart3, 
  Clock, 
  Settings,
  X,
  Target,
  Mic,
  MicOff,
  Edit2,
  Download,
  Award,
  Calendar,
  Zap,
  ChevronRight,
  TrendingUp,
  Briefcase,
  Heart
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { AppState, Task, DailyLog, Priority, Frequency, Category, Goal, MissedReason, Badge } from './types';
import { loadState, saveState } from './services/storage';
import { calculateStreak, calculateWeeklyScore, getHeatmapData, getTodayStr, formatDate } from './services/analytics';
import { CATEGORIES, PRIORITIES, NAV_ITEMS } from './constants';
import HabitHeatmap from './components/HabitHeatmap';
import AICoach from './components/AICoach';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(loadState());
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Modals
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isReasonModalOpen, setIsReasonModalOpen] = useState<{ isOpen: boolean; log: DailyLog | null }>({ isOpen: false, log: null });
  
  // Form State for Task Modal
  const [selectedFrequency, setSelectedFrequency] = useState<Frequency>('Daily');
  const [selectedCustomDays, setSelectedCustomDays] = useState<number[]>([]);
  
  // Voice Input
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Persistence
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Handle editing state for frequency
  useEffect(() => {
    if (editingTask) {
      setSelectedFrequency(editingTask.frequency);
      setSelectedCustomDays(editingTask.customDays || []);
    } else if (isTaskModalOpen) {
      setSelectedFrequency('Daily');
      setSelectedCustomDays([]);
    }
  }, [editingTask, isTaskModalOpen]);

  // Voice Input Setup
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        const titleInput = document.getElementById('task-title-input') as HTMLInputElement;
        if (titleInput) titleInput.value = transcript;
        setIsListening(false);
      };
      recognitionRef.current.onerror = () => setIsListening(false);
      recognitionRef.current.onend = () => setIsListening(false);
    }
  }, []);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      setIsListening(true);
      recognitionRef.current?.start();
    }
  };

  // Celebration Logic
  const celebrate = () => {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#4f46e5', '#10b981', '#f59e0b', '#ec4899']
    });
  };

  // Handlers
  const upsertTask = (taskData: Omit<Task, 'id' | 'createdAt' | 'isArchived'>) => {
    if (editingTask) {
      setState(prev => ({
        ...prev,
        tasks: prev.tasks.map(t => t.id === editingTask.id ? { ...t, ...taskData } : t)
      }));
    } else {
      const newTask: Task = {
        ...taskData,
        id: Math.random().toString(36).substr(2, 9),
        createdAt: Date.now(),
        isArchived: false,
      };
      setState(prev => ({ ...prev, tasks: [...prev.tasks, newTask] }));
    }
    setIsTaskModalOpen(false);
    setEditingTask(null);
  };

  const toggleTask = (taskId: string, date: string) => {
    const existingLog = state.logs.find(l => l.taskId === taskId && l.date === date);
    if (existingLog) {
      if (existingLog.isCompleted) {
        setIsReasonModalOpen({ isOpen: true, log: existingLog });
      } else {
        // Re-completing
        celebrate();
        setState(prev => ({
          ...prev,
          logs: prev.logs.map(l => l.taskId === taskId && l.date === date ? { ...l, isCompleted: true, missedReason: undefined } : l)
        }));
      }
    } else {
      // First time completion
      celebrate();
      const newLog: DailyLog = { taskId, date, isCompleted: true };
      setState(prev => ({ ...prev, logs: [...prev.logs, newLog] }));
    }
  };

  const handleReasonSubmit = (reason: MissedReason) => {
    if (isReasonModalOpen.log) {
      const { taskId, date } = isReasonModalOpen.log;
      setState(prev => ({
        ...prev,
        logs: prev.logs.map(l => l.taskId === taskId && l.date === date ? { ...l, isCompleted: false, missedReason: reason } : l)
      }));
    }
    setIsReasonModalOpen({ isOpen: false, log: null });
  };

  const deleteTask = (id: string) => {
    if (confirm('Are you sure you want to delete this habit? All history will be lost.')) {
      setState(prev => ({
        ...prev,
        tasks: prev.tasks.filter(t => t.id !== id),
        logs: prev.logs.filter(l => l.taskId !== id)
      }));
    }
  };

  const addGoal = (title: string, target: number, unit: string) => {
    const newGoal: Goal = {
      id: Math.random().toString(36).substr(2, 9),
      title,
      target,
      current: 0,
      unit,
      year: new Date().getFullYear()
    };
    setState(prev => ({ ...prev, goals: [...prev.goals, newGoal] }));
    setIsGoalModalOpen(false);
  };

  const exportData = () => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + "Date,Task,Category,Status,Reason\n"
      + state.logs.map(l => {
          const task = state.tasks.find(t => t.id === l.taskId);
          return `${l.date},"${task?.title || 'Unknown'}","${task?.category || 'N/A'}",${l.isCompleted ? 'Completed' : 'Missed'},${l.missedReason || 'N/A'}`;
        }).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ascend_habit_report_${new Date().getFullYear()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Memoized data
  const todayStr = useMemo(() => getTodayStr(), []);
  const currentDayOfWeek = new Date().getDay();
  const currentYear = new Date().getFullYear();

  const todayTasks = useMemo(() => {
    return state.tasks.filter(t => {
      if (t.isArchived) return false;
      if (t.frequency === 'Daily') return true;
      if (t.frequency === 'Custom' && t.customDays) {
        return t.customDays.includes(currentDayOfWeek);
      }
      if (t.frequency === 'Weekly') {
        return currentDayOfWeek === 1; // Assuming Monday for weekly tasks
      }
      return true;
    });
  }, [state.tasks, currentDayOfWeek]);

  const weeklyScore = useMemo(() => calculateWeeklyScore(state), [state]);
  const heatmapData = useMemo(() => getHeatmapData(state, currentYear), [state, currentYear]);

  const completionPercentage = useMemo(() => {
    if (todayTasks.length === 0) return 0;
    const completedCount = todayTasks.filter(t => state.logs.some(l => l.taskId === t.id && l.date === todayStr && l.isCompleted)).length;
    return Math.round((completedCount / todayTasks.length) * 100);
  }, [todayTasks, state.logs, todayStr]);

  // Recurring Weekly Badge Logic
  useEffect(() => {
    const today = new Date();
    const startOfYear = new Date(today.getFullYear(), 0, 1);
    const weekNum = Math.ceil((((today.getTime() - startOfYear.getTime()) / 86400000) + startOfYear.getDay() + 1) / 7);
    const weekKey = `${today.getFullYear()}-W${weekNum}`;

    const newBadges: Badge[] = [...state.badges];
    const longestStreak = Math.max(...state.tasks.map(t => calculateStreak(t.id, state.logs).best), 0);
    
    // One-time badges
    if (longestStreak >= 7 && !newBadges.find(b => b.id === 'streak-7')) {
      newBadges.push({ id: 'streak-7', name: 'Starter Streak', description: '7 Days of consistency', icon: '🔥', earnedAt: Date.now() });
    }
    if (longestStreak >= 30 && !newBadges.find(b => b.id === 'streak-30')) {
      newBadges.push({ id: 'streak-30', name: 'Monthly Master', description: '30 Days of consistency', icon: '🏆', earnedAt: Date.now() });
    }

    // Weekly recurring badges (Earned once per week)
    const perfectWeekId = `perfect-week-${weekKey}`;
    if (weeklyScore >= 90 && !newBadges.find(b => b.id === perfectWeekId)) {
      newBadges.push({ 
        id: perfectWeekId, 
        name: `Elite Week ${weekNum}`, 
        description: `Score > 90% in week ${weekNum}`, 
        icon: '💎', 
        earnedAt: Date.now() 
      });
    }

    const warriorId = `warrior-${weekKey}`;
    const last7DaysStrings = Array.from({length: 7}, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - i);
        return d.toISOString().split('T')[0];
    });
    const completedEveryDay = last7DaysStrings.every(date => state.logs.some(l => l.date === date && l.isCompleted));
    
    if (completedEveryDay && !newBadges.find(b => b.id === warriorId)) {
      newBadges.push({
          id: warriorId,
          name: `Daily Warrior W${weekNum}`,
          description: `Completed tasks every day in week ${weekNum}`,
          icon: '⚔️',
          earnedAt: Date.now()
      });
    }

    if (newBadges.length !== state.badges.length) {
      setState(prev => ({ ...prev, badges: newBadges }));
    }
  }, [state.logs, weeklyScore, state.tasks.length]);

  return (
    <div className="min-h-screen pb-24 lg:pb-0 lg:pl-64 bg-slate-50">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex flex-col fixed left-0 top-0 bottom-0 w-64 bg-white border-r border-slate-200 p-6 z-30">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
            <Zap className="w-6 h-6" />
          </div>
          <h1 className="font-bold text-xl tracking-tight">Ascend <span className="text-indigo-600">Habit</span></h1>
        </div>
        <nav className="space-y-2 flex-1">
          {NAV_ITEMS.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all ${
                activeTab === item.id ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              {React.cloneElement(item.icon as React.ReactElement, { className: 'w-5 h-5' })}
              {item.label}
            </button>
          ))}
        </nav>
        <div className="mt-auto pt-6 border-t border-slate-100">
          <div className="p-4 bg-slate-50 rounded-2xl">
            <p className="text-xs text-slate-400 mb-1 uppercase tracking-widest font-bold">Performance Score</p>
            <div className="flex items-end justify-between">
              <span className="text-2xl font-bold text-slate-800">{weeklyScore}%</span>
              <span className="text-xs text-emerald-500 font-medium mb-1">
                {weeklyScore >= 90 ? 'Excellent' : weeklyScore >= 70 ? 'Good' : 'Needs Focus'}
              </span>
            </div>
            <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2 overflow-hidden">
              <div className="bg-indigo-600 h-full rounded-full transition-all duration-1000 ease-out" style={{ width: `${weeklyScore}%` }} />
            </div>
          </div>
          
          {/* Watermark Credit Desktop */}
          <div className="mt-6 pt-4 border-t border-slate-50 text-center opacity-40 hover:opacity-100 transition-opacity">
            <p className="text-[9px] text-slate-400 uppercase tracking-widest font-black flex items-center justify-center gap-1">
              Designed by
            </p>
            <p className="text-[11px] text-slate-600 font-bold mt-0.5">Kondragunta Naveen</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto p-4 lg:p-10 animate-in fade-in slide-in-from-bottom-2 duration-500">
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-3xl font-bold text-slate-900">Today's Focus</h2>
                <p className="text-slate-500">Mastering your life, one habit at a time.</p>
              </div>
              <button 
                onClick={() => { setEditingTask(null); setIsTaskModalOpen(true); }}
                className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-full font-semibold shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95"
              >
                <Plus className="w-5 h-5" /> New Habit
              </button>
            </header>

            <AICoach state={state} />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-6">
                <div className="relative w-20 h-20">
                  <svg className="w-full h-full" viewBox="0 0 36 36">
                    <path className="text-slate-100" strokeWidth="3" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                    <path className="text-indigo-600 transition-all duration-1000 ease-out" strokeWidth="3" strokeDasharray={`${completionPercentage}, 100`} strokeLinecap="round" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center font-bold text-indigo-600">{completionPercentage}%</div>
                </div>
                <div>
                  <h3 className="font-bold text-slate-800">Daily Completion</h3>
                  <p className="text-sm text-slate-500">{todayTasks.filter(t => state.logs.some(l => l.taskId === t.id && l.date === todayStr && l.isCompleted)).length} of {todayTasks.length} done</p>
                </div>
              </div>
              <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-6">
                <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-500">
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800">{state.badges.length} Badges Earned</h3>
                  <p className="text-sm text-slate-500">Consistency pays off.</p>
                </div>
              </div>
            </div>

            <section className="space-y-4">
              <div className="flex items-center justify-between px-2">
                <h3 className="font-bold text-lg">Habits for {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</h3>
              </div>
              <div className="space-y-3">
                {todayTasks.length === 0 ? (
                  <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-slate-200">
                    <Plus className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                    <p className="text-slate-400">No habits scheduled for today.</p>
                  </div>
                ) : (
                  todayTasks.sort((a,b) => b.priority.length - a.priority.length).map((task, idx) => {
                    const isDone = state.logs.some(l => l.taskId === task.id && l.date === todayStr && l.isCompleted);
                    const streak = calculateStreak(task.id, state.logs);
                    const cat = CATEGORIES.find(c => c.value === task.category);
                    
                    return (
                      <div 
                        key={task.id} 
                        style={{ animationDelay: `${idx * 0.05}s` }}
                        className={`group bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4 transition-all hover:border-indigo-200 task-appear ${isDone ? 'opacity-60 grayscale' : ''}`}
                      >
                        <button 
                          onClick={() => toggleTask(task.id, todayStr)}
                          className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${isDone ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-100 animate-pop' : 'border-2 border-slate-200 text-slate-300 hover:border-indigo-400 hover:text-indigo-400'}`}
                        >
                          {isDone ? <CheckCircle2 className="w-6 h-6" /> : <Circle className="w-6 h-6" />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <h4 className={`font-semibold truncate transition-all duration-300 ${isDone ? 'line-through text-slate-400' : 'text-slate-800'}`}>{task.title}</h4>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${cat?.color} text-white`}>
                              {task.category}
                            </span>
                            <span className="text-xs text-slate-400 flex items-center gap-1 font-medium">
                              <Zap className="w-3 h-3 text-amber-500 fill-amber-500" /> {streak.current} day streak
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                           <button 
                            onClick={() => { setEditingTask(task); setIsTaskModalOpen(true); }}
                            className="p-2 text-slate-300 hover:text-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => deleteTask(task.id)}
                            className="p-2 text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'tasks' && (
          <div className="space-y-8">
            <header className="flex items-center justify-between">
              <div>
                <h2 className="text-3xl font-bold text-slate-900">All Habits</h2>
                <p className="text-slate-500">Review and refine your long-term routines</p>
              </div>
              <button onClick={() => { setEditingTask(null); setIsTaskModalOpen(true); }} className="bg-indigo-600 text-white p-3 rounded-2xl shadow-lg hover:bg-indigo-700 transition-all">
                <Plus className="w-6 h-6" />
              </button>
            </header>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {state.tasks.map(task => {
                const streak = calculateStreak(task.id, state.logs);
                return (
                  <div key={task.id} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all task-appear">
                    <div className="flex items-start justify-between mb-4">
                      <div className={`p-3 rounded-2xl ${CATEGORIES.find(c => c.value === task.category)?.color} text-white`}>
                        {CATEGORIES.find(c => c.value === task.category)?.icon}
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => { setEditingTask(task); setIsTaskModalOpen(true); }} className="p-2 text-slate-400 hover:text-indigo-600"><Edit2 className="w-4 h-4" /></button>
                        <button onClick={() => deleteTask(task.id)} className="p-2 text-slate-400 hover:text-rose-500"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>
                    <h3 className="font-bold text-lg text-slate-800 mb-1">{task.title}</h3>
                    <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
                      <span className="flex items-center gap-1 font-medium"><Zap className="w-4 h-4 text-amber-500" /> {streak.current}d current</span>
                      <span className="flex items-center gap-1 font-medium"><TrendingUp className="w-4 h-4 text-emerald-500" /> {streak.best}d best</span>
                      <span className="bg-slate-50 px-2 py-1 rounded-lg text-[10px] font-bold uppercase">{task.frequency}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'stats' && (
          <div className="space-y-8">
            <header>
              <h2 className="text-3xl font-bold text-slate-900">Global Performance</h2>
              <p className="text-slate-500">A high-level view of your life discipline</p>
            </header>

            <HabitHeatmap data={heatmapData} year={currentYear} />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 text-center task-appear">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Longest Streak</p>
                <div className="text-3xl font-bold text-slate-800">
                  {Math.max(...state.tasks.map(t => calculateStreak(t.id, state.logs).best), 0)}
                </div>
                <p className="text-xs text-slate-400 mt-1">Days across all habits</p>
              </div>
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 text-center task-appear" style={{ animationDelay: '0.1s' }}>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Total Completions</p>
                <div className="text-3xl font-bold text-slate-800">{state.logs.filter(l => l.isCompleted).length}</div>
                <p className="text-xs text-slate-400 mt-1">Lifetime success logs</p>
              </div>
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 text-center task-appear" style={{ animationDelay: '0.2s' }}>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Avg Consistency</p>
                <div className="text-3xl font-bold text-slate-800">{weeklyScore}%</div>
                <p className="text-xs text-slate-400 mt-1">Efficiency rating</p>
              </div>
            </div>

            <section className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 task-appear">
              <h3 className="font-bold text-xl mb-6 flex items-center gap-2">
                <BarChart3 className="w-6 h-6 text-indigo-600" /> Category Intelligence
              </h3>
              <div className="space-y-6">
                {CATEGORIES.map(cat => {
                  const catTasks = state.tasks.filter(t => t.category === cat.value);
                  const catLogs = state.logs.filter(l => catTasks.some(t => t.id === l.taskId));
                  const pct = catLogs.length > 0 ? Math.round((catLogs.filter(l => l.isCompleted).length / catLogs.length) * 100) : 0;
                  
                  return (
                    <div key={cat.value} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={`p-1.5 rounded-lg ${cat.color} text-white`}>{cat.icon}</div>
                          <span className="font-medium text-slate-700">{cat.value}</span>
                        </div>
                        <span className="text-sm font-bold text-slate-900">{pct}%</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div className={`${cat.color} h-full transition-all duration-1000 ease-out`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'goals' && (
          <div className="space-y-8">
            <header className="flex items-center justify-between">
              <div>
                <h2 className="text-3xl font-bold text-slate-900">Current Goals</h2>
                <p className="text-slate-500">Major milestones for your current journey</p>
              </div>
              <button 
                onClick={() => setIsGoalModalOpen(true)}
                className="bg-indigo-600 text-white px-5 py-2.5 rounded-full font-bold shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95"
              >
                Set Goal
              </button>
            </header>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {state.goals.length === 0 ? (
                <div className="col-span-full py-20 text-center bg-white rounded-3xl border-2 border-dashed border-slate-100 task-appear">
                  <Target className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                  <p className="text-slate-400">No active goals. Aim high!</p>
                </div>
              ) : (
                state.goals.map(goal => (
                  <div key={goal.id} className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm relative group task-appear">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="font-bold text-xl text-slate-800">{goal.title}</h3>
                      <button 
                        onClick={() => setState(p => ({ ...p, goals: p.goals.filter(g => g.id !== goal.id) }))}
                        className="text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"
                      ><Trash2 className="w-5 h-5" /></button>
                    </div>
                    <div className="flex items-end justify-between mb-2">
                      <span className="text-3xl font-black text-indigo-600">{goal.current} <span className="text-base font-medium text-slate-400 uppercase">{goal.unit}</span></span>
                      <span className="text-sm font-bold text-slate-400">Target: {goal.target}</span>
                    </div>
                    <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
                      <div className="bg-indigo-600 h-full transition-all duration-1000 ease-out" style={{ width: `${Math.min(100, (goal.current / goal.target) * 100)}%` }} />
                    </div>
                    <div className="mt-6 flex gap-2">
                      <button 
                        onClick={() => setState(p => ({ ...p, goals: p.goals.map(g => g.id === goal.id ? { ...g, current: Math.max(0, g.current - 1) } : g) }))}
                        className="px-4 py-3 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-2xl font-bold transition-all"
                      >-</button>
                      <button 
                        onClick={() => {
                          setState(p => ({ ...p, goals: p.goals.map(g => g.id === goal.id ? { ...g, current: g.current + 1 } : g) }));
                          if (goal.current + 1 >= goal.target) celebrate();
                        }}
                        className="flex-1 py-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-2xl font-bold transition-all"
                      >
                        Log Progress
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="space-y-8">
            <header className="text-center task-appear">
              <div className="w-24 h-24 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl font-black shadow-inner">
                JD
              </div>
              <h2 className="text-3xl font-bold text-slate-900">High Performer</h2>
              <p className="text-slate-500">Your collection of earned achievements.</p>
            </header>

            <section className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 task-appear">
              <h3 className="font-bold text-xl mb-6 flex items-center gap-2">
                <Award className="w-6 h-6 text-indigo-600" /> All Achievements
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {state.badges.length === 0 ? (
                  <p className="col-span-full text-slate-400 text-center py-6">Keep logging habits to unlock badges!</p>
                ) : (
                  [...state.badges].sort((a,b) => b.earnedAt - a.earnedAt).map(badge => (
                    <div key={badge.id} className="text-center p-4 bg-slate-50 rounded-2xl group hover:bg-indigo-50 transition-all border border-transparent hover:border-indigo-100">
                      <div className="text-4xl mb-2 group-hover:scale-110 transition-transform">{badge.icon}</div>
                      <h4 className="font-bold text-sm text-slate-800">{badge.name}</h4>
                      <p className="text-[10px] text-slate-400 leading-tight mt-1">{badge.description}</p>
                      <p className="text-[8px] text-indigo-400 font-bold mt-2 uppercase tracking-tighter">
                        {new Date(badge.earnedAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="bg-slate-900 text-white p-8 rounded-3xl shadow-xl flex flex-col md:flex-row items-center justify-between gap-6 task-appear">
              <div>
                <h3 className="text-xl font-bold mb-1">Export Life Archive</h3>
                <p className="text-slate-400 text-sm">Download your full performance history as a CSV.</p>
              </div>
              <button 
                onClick={exportData}
                className="flex items-center gap-2 bg-indigo-600 px-6 py-3 rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-900/40"
              >
                <Download className="w-5 h-5" /> Export Data
              </button>
            </section>
          </div>
        )}

        {/* Global Footer Credit (Mobile only visible at end of scroll) */}
        <footer className="mt-12 mb-8 text-center lg:hidden opacity-30">
          <p className="text-[10px] text-slate-400 uppercase tracking-widest font-black">
            Designed by
          </p>
          <p className="text-xs text-slate-500 font-bold">Kondragunta Naveen</p>
        </footer>
      </main>

      {/* Mobile Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-6 py-3 flex items-center justify-between z-40 pb-safe shadow-2xl">
        {NAV_ITEMS.map(item => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`flex flex-col items-center gap-1 transition-all ${
              activeTab === item.id ? 'text-indigo-600 scale-110' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            {item.icon}
            <span className="text-[10px] font-bold uppercase tracking-tight">{item.label}</span>
          </button>
        ))}
      </nav>

      {/* Goal Modal */}
      {isGoalModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200">
             <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-900">Set New Goal</h3>
              <button onClick={() => setIsGoalModalOpen(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              addGoal(
                fd.get('title') as string,
                parseInt(fd.get('target') as string || '0'),
                fd.get('unit') as string || ''
              );
            }} className="p-6 space-y-5">
               <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Goal Title</label>
                <input required name="title" type="text" placeholder="e.g., Read 50 Books" className="w-full bg-slate-50 border-0 focus:ring-2 focus:ring-indigo-500 rounded-2xl px-4 py-4 outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Target Value</label>
                  <input required name="target" type="number" min="1" placeholder="50" className="w-full bg-slate-50 border-0 focus:ring-2 focus:ring-indigo-500 rounded-2xl px-4 py-4 outline-none" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Unit</label>
                  <input required name="unit" type="text" placeholder="Books" className="w-full bg-slate-50 border-0 focus:ring-2 focus:ring-indigo-500 rounded-2xl px-4 py-4 outline-none" />
                </div>
              </div>
              <button type="submit" className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all">
                Add Goal
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Task Modal (Add/Edit) */}
      {isTaskModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <h3 className="text-xl font-bold text-slate-900">{editingTask ? 'Edit Habit' : 'Create New Habit'}</h3>
              <button onClick={() => { setIsTaskModalOpen(false); setEditingTask(null); }} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              upsertTask({
                title: fd.get('title') as string,
                category: fd.get('category') as Category,
                priority: fd.get('priority') as Priority,
                frequency: selectedFrequency,
                customDays: selectedFrequency === 'Custom' ? selectedCustomDays : undefined,
              });
            }} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto hide-scrollbar">
              <div className="space-y-1.5 relative">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Habit Name</label>
                <div className="relative">
                  <input 
                    id="task-title-input"
                    required 
                    name="title" 
                    defaultValue={editingTask?.title} 
                    type="text" 
                    placeholder="e.g., Read 20 Pages" 
                    className="w-full bg-slate-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white focus:ring-0 rounded-2xl px-4 py-4 pr-12 transition-all outline-none" 
                  />
                  <button 
                    type="button"
                    onClick={toggleListening}
                    className={`absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-xl transition-all ${isListening ? 'bg-rose-500 text-white animate-pulse' : 'text-slate-300 hover:text-indigo-500'}`}
                  >
                    {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Category</label>
                  <select name="category" defaultValue={editingTask?.category || 'Other'} className="w-full bg-slate-50 border-0 focus:ring-2 focus:ring-indigo-500 rounded-2xl px-4 py-4 appearance-none cursor-pointer outline-none">
                    {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.value}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Priority</label>
                  <select name="priority" defaultValue={editingTask?.priority || 'Medium'} className="w-full bg-slate-50 border-0 focus:ring-2 focus:ring-indigo-500 rounded-2xl px-4 py-4 appearance-none cursor-pointer outline-none">
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Frequency</label>
                <select 
                  name="frequency" 
                  value={selectedFrequency}
                  onChange={(e) => setSelectedFrequency(e.target.value as Frequency)}
                  className="w-full bg-slate-50 border-0 focus:ring-2 focus:ring-indigo-500 rounded-2xl px-4 py-4 appearance-none cursor-pointer outline-none"
                >
                  <option value="Daily">Every Day</option>
                  <option value="Weekly">Weekly (Mon)</option>
                  <option value="Custom">Custom Days</option>
                </select>
              </div>

              {selectedFrequency === 'Custom' && (
                <div className="space-y-3 p-4 bg-slate-50 rounded-2xl animate-in fade-in slide-in-from-top-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Select Days</label>
                  <div className="flex justify-between gap-1">
                    {DAYS.map((day, idx) => (
                      <button
                        key={day}
                        type="button"
                        onClick={() => {
                          setSelectedCustomDays(prev => 
                            prev.includes(idx) ? prev.filter(i => i !== idx) : [...prev, idx]
                          );
                        }}
                        className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
                          selectedCustomDays.includes(idx) 
                            ? 'bg-indigo-600 text-white shadow-md' 
                            : 'bg-white text-slate-400 hover:bg-slate-100'
                        }`}
                      >
                        {day}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button type="submit" className="w-full bg-indigo-600 text-white py-5 rounded-2xl font-bold shadow-xl shadow-indigo-200 hover:bg-indigo-700 hover:-translate-y-1 active:translate-y-0 transition-all text-lg">
                {editingTask ? 'Save Changes' : 'Launch Habit'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Reason Modal */}
      {isReasonModalOpen.isOpen && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-sm rounded-[2.5rem] overflow-hidden shadow-2xl p-10 text-center animate-in fade-in zoom-in slide-in-from-bottom-4 duration-300">
            <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center text-amber-500 mx-auto mb-8 shadow-inner">
              <Clock className="w-10 h-10" />
            </div>
            <h3 className="text-2xl font-black text-slate-900 mb-3 tracking-tight">Pause your streak?</h3>
            <p className="text-slate-500 mb-8 leading-relaxed">It's okay to miss a day. Sharing why helps Ascend AI optimize your schedule.</p>
            <div className="grid grid-cols-1 gap-3">
              {(['Busy', 'Forgot', 'Lazy', 'Health', 'Other'] as MissedReason[]).map(reason => (
                <button
                  key={reason}
                  onClick={() => handleReasonSubmit(reason)}
                  className="bg-slate-50 hover:bg-indigo-600 hover:text-white py-4 rounded-2xl font-bold transition-all text-slate-700 shadow-sm"
                >
                  {reason}
                </button>
              ))}
              <button 
                onClick={() => setIsReasonModalOpen({ isOpen: false, log: null })}
                className="mt-4 text-slate-400 font-bold text-sm uppercase tracking-widest hover:text-slate-600 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
