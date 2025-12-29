
import React from 'react';

interface Props {
  data: Record<string, number>;
  year: number;
}

const HabitHeatmap: React.FC<Props> = ({ data, year }) => {
  const daysInYear = year % 4 === 0 ? 366 : 365;
  const startDate = new Date(year, 0, 1);
  const startDayOfWeek = startDate.getDay(); // 0 (Sun) to 6 (Sat)
  
  const weeks: (string | null)[][] = Array.from({ length: 53 }, () => Array(7).fill(null));

  let currentDay = new Date(startDate);
  for (let i = 0; i < daysInYear; i++) {
    const dateStr = currentDay.toISOString().split('T')[0];
    const weekIdx = Math.floor((i + startDayOfWeek) / 7);
    const dayIdx = (i + startDayOfWeek) % 7;
    if (weekIdx < 53) {
      weeks[weekIdx][dayIdx] = dateStr;
    }
    currentDay.setDate(currentDay.getDate() + 1);
  }

  const getColor = (count: number) => {
    if (!count) return 'bg-slate-100';
    if (count === 1) return 'bg-emerald-200';
    if (count === 2) return 'bg-emerald-400';
    if (count >= 3) return 'bg-emerald-600';
    return 'bg-slate-100';
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 overflow-x-auto hide-scrollbar">
      <h3 className="text-sm font-semibold text-slate-500 mb-4 uppercase tracking-wider">Consistency Heatmap {year}</h3>
      <div className="flex gap-1 min-w-[700px]">
        {weeks.map((week, wIdx) => (
          <div key={wIdx} className="flex flex-col gap-1">
            {week.map((date, dIdx) => {
              const count = date ? data[date] || 0 : 0;
              return (
                <div
                  key={dIdx}
                  title={date || 'No data'}
                  className={`w-3 h-3 rounded-sm ${date ? getColor(count) : 'bg-transparent'}`}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 mt-4 text-[10px] text-slate-400">
        <span>Less</span>
        <div className="flex gap-1">
          <div className="w-2 h-2 rounded-sm bg-slate-100" />
          <div className="w-2 h-2 rounded-sm bg-emerald-200" />
          <div className="w-2 h-2 rounded-sm bg-emerald-400" />
          <div className="w-2 h-2 rounded-sm bg-emerald-600" />
        </div>
        <span>More</span>
      </div>
    </div>
  );
};

export default HabitHeatmap;
