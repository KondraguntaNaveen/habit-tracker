
import React, { useState, useEffect } from 'react';
import { Bot, Sparkles, RefreshCw } from 'lucide-react';
import { getAIInsights } from '../services/gemini';
import { AppState } from '../types';

interface Props {
  state: AppState;
}

const AICoach: React.FC<Props> = ({ state }) => {
  const [insight, setInsight] = useState<string>('Analyzing your 2026 performance...');
  const [loading, setLoading] = useState(false);

  const fetchInsight = async () => {
    setLoading(true);
    const result = await getAIInsights(state);
    setInsight(result);
    setLoading(false);
  };

  useEffect(() => {
    fetchInsight();
  }, []);

  return (
    <div className="bg-gradient-to-br from-indigo-600 to-purple-700 text-white p-6 rounded-3xl shadow-xl relative overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Bot className="w-6 h-6" />
            <h2 className="font-bold text-lg">AI Productivity Coach</h2>
          </div>
          <button 
            onClick={fetchInsight}
            disabled={loading}
            className="p-1 hover:bg-white/20 rounded-lg transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
        
        <div className="prose prose-invert prose-sm max-w-none">
          <p className="leading-relaxed opacity-90 italic">
            {insight}
          </p>
        </div>

        <div className="mt-4 flex items-center gap-2 text-xs font-medium bg-white/10 w-fit px-3 py-1.5 rounded-full">
          <Sparkles className="w-3 h-3 text-amber-300" />
          <span>Optimized for your 2026 goals</span>
        </div>
      </div>
    </div>
  );
};

export default AICoach;
