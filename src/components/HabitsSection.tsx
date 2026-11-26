import React, { useMemo, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import type { Habit, HabitCategory } from '../types';

function getLast7Days(): { iso: string; shortDay: string; dayNum: string }[] {
  const days: { iso: string; shortDay: string; dayNum: string }[] = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    days.push({
      iso,
      shortDay: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: String(d.getDate()),
    });
  }
  return days;
}

const CATEGORY_LABELS: Record<HabitCategory, string> = {
  movement: 'Movement',
  sleep: 'Sleep Routine',
  hydration: 'Hydration',
  mindfulness: 'Mindfulness',
  nutrition: 'Nutrition',
};

export const HabitsSection: React.FC<{
  habits: Habit[];
  onCreateHabit: (input: {
    title: string;
    category: HabitCategory;
    targetDaysPerWeek: number;
  }) => Promise<void>;
  onToggleDate: (habit: Habit, dateStr: string) => Promise<void>;
  onDeleteHabit: (habitId: string) => Promise<void>;
}> = ({ habits, onCreateHabit, onToggleDate, onDeleteHabit }) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<HabitCategory>('movement');
  const [targetDays, setTargetDays] = useState(5);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const last7Days = useMemo(() => getLast7Days(), []);
  const last7Set = useMemo(() => new Set(last7Days.map((d) => d.iso)), [last7Days]);

  const weeklySummary = useMemo(() => {
    if (habits.length === 0) return { completed: 0, target: 0, pct: 0 };
    let completed = 0;
    let target = 0;
    for (const h of habits) {
      completed += h.completedDates.filter((d) => last7Set.has(d)).length;
      target += h.targetDaysPerWeek;
    }
    return {
      completed,
      target,
      pct: target > 0 ? Math.min(100, Math.round((completed / target) * 100)) : 0,
    };
  }, [habits, last7Set]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Enter a habit name.');
      return;
    }
    setError(null);
    setCreating(true);
    try {
      await onCreateHabit({
        title: title.trim(),
        category,
        targetDaysPerWeek: targetDays,
      });
      setTitle('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create habit.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Weekly Consistency Header & New Habit Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-4 bg-white border border-[#E4E7E4] rounded-xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#141C18]">Weekly Consistency</h2>
            <p className="mt-1 text-xs text-[#526058]">
              Combined completion across your {habits.length} tracked habit{habits.length === 1 ? '' : 's'}
            </p>
          </div>
          <div className="mt-6">
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-semibold text-[#141C18] font-mono tabular-nums">
                {weeklySummary.pct}%
              </span>
              <span className="text-xs font-mono tabular-nums text-[#526058]">
                {weeklySummary.completed} / {weeklySummary.target} check-ins
              </span>
            </div>
            <div className="mt-3 h-2.5 w-full bg-[#EFF3F0] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1F6E4A] rounded-full transition-all"
                style={{ width: `${weeklySummary.pct}%` }}
              />
            </div>
          </div>
        </div>

        <form
          onSubmit={handleAdd}
          className="lg:col-span-8 bg-white border border-[#E4E7E4] rounded-xl p-5 sm:p-6"
        >
          <h3 className="text-base font-semibold text-[#141C18]">Create a Personal Habit</h3>
          <p className="mt-1 text-xs text-[#526058]">
            Choose a clear daily action and set how many days per week you aim to complete it.
          </p>

          {error && (
            <div className="mt-3 p-2.5 text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
              {error}
            </div>
          )}

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-5">
              <label className="block text-xs font-medium text-[#37433D] mb-1.5">Habit Title</label>
              <input
                type="text"
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., 15-minute morning stretch"
                className="w-full px-3 py-2 text-sm bg-white border border-[#D7DDD8] rounded-lg focus:outline-none focus:border-[#1F6E4A]"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-[#37433D] mb-1.5">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as HabitCategory)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D7DDD8] rounded-lg focus:outline-none focus:border-[#1F6E4A]"
              >
                {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#37433D] mb-1.5">
                Days / Wk
              </label>
              <select
                value={targetDays}
                onChange={(e) => setTargetDays(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-[#D7DDD8] rounded-lg focus:outline-none focus:border-[#1F6E4A]"
              >
                {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                  <option key={n} value={n}>
                    {n} / wk
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={creating}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1F6E4A] rounded-lg hover:bg-[#195A3C] disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* 7-Day Habit Matrix */}
      <div className="bg-white border border-[#E4E7E4] rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[#EEF1EE] flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-[#141C18]">7-Day Habit Check-Off</h3>
            <p className="text-xs text-[#526058]">
              Click any day cell to log or undo completion
            </p>
          </div>
        </div>

        {habits.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#526058]">
            No habits created yet. Add a daily habit above to start monitoring your weekly consistency.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EEF1EE] bg-[#FAFBF9] text-xs font-medium text-[#526058]">
                  <th className="py-3 px-5 min-w-[220px]">Habit</th>
                  {last7Days.map((d) => (
                    <th key={d.iso} className="py-3 px-2 text-center font-mono tabular-nums">
                      <div>{d.shortDay}</div>
                      <div className="text-[11px] text-[#7A8780]">{d.dayNum}</div>
                    </th>
                  ))}
                  <th className="py-3 px-4 text-right">Weekly Goal</th>
                  <th className="py-3 px-5 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1EE] text-sm">
                {habits.map((habit) => {
                  const completedSet = new Set(habit.completedDates);
                  const weekCount = last7Days.filter((d) => completedSet.has(d.iso)).length;
                  const metGoal = weekCount >= habit.targetDaysPerWeek;

                  return (
                    <tr key={habit.id} className="hover:bg-[#FAFBF9] transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-[#141C18]">{habit.title}</div>
                        <div className="mt-0.5 text-xs text-[#526058]">
                          {CATEGORY_LABELS[habit.category]}
                          {habit.source === 'sample' ? ' · Sample' : ''}
                        </div>
                      </td>

                      {last7Days.map((d) => {
                        const checked = completedSet.has(d.iso);
                        return (
                          <td key={d.iso} className="py-3.5 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => onToggleDate(habit, d.iso)}
                              aria-label={`${habit.title} on ${d.iso}: ${checked ? 'completed' : 'not completed'}`}
                              className={`w-8 h-8 mx-auto rounded-lg border inline-flex items-center justify-center transition-colors ${
                                checked
                                  ? 'bg-[#1F6E4A] border-[#1F6E4A] text-white'
                                  : 'bg-white border-[#D7DDD8] text-transparent hover:border-[#1F6E4A]'
                              }`}
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          </td>
                        );
                      })}

                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs">
                        <span
                          className={
                            metGoal ? 'text-[#1F6E4A] font-semibold' : 'text-[#141C18] font-medium'
                          }
                        >
                          {weekCount} / {habit.targetDaysPerWeek}
                        </span>
                      </td>

                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteHabit(habit.id)}
                          aria-label={`Delete habit ${habit.title}`}
                          className="p-1.5 text-[#526058] hover:text-[#B91C1C] rounded-md hover:bg-[#FEF2F2] transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
