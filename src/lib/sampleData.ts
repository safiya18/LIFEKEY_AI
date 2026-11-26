import type { HabitCategory } from '../types';

function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface SampleHealthRow {
  date: string;
  steps: number;
  sleepHours: number;
  sleepQuality: number;
  heartRateBpm: number;
  activeMinutes: number;
  waterLiters: number;
  energyLevel: number;
  notes: string;
}

export interface SampleHabitRow {
  id: string;
  title: string;
  category: HabitCategory;
  targetDaysPerWeek: number;
  completedDates: string[];
}

export function buildSampleDataset(referenceDate = new Date()): {
  entries: SampleHealthRow[];
  habits: SampleHabitRow[];
} {
  // 28-day realistic trajectory:
  // Weeks 1-2 steady baseline (~8.4k steps, ~7.5h sleep, 64 bpm)
  // Recent 7 days show a realistic sleep dip (~6.2h) & midweek step drop so Gemini finds authentic patterns.
  const patternRows = [
    { steps: 8600, sleep: 7.6, sq: 4, hr: 63, active: 42, water: 2.3, energy: 4, note: 'Morning walk and light stretching' },
    { steps: 9200, sleep: 7.4, sq: 4, hr: 62, active: 48, water: 2.5, energy: 4, note: 'Consistent pace throughout day' },
    { steps: 7900, sleep: 7.8, sq: 5, hr: 61, active: 35, water: 2.2, energy: 5, note: 'Felt well rested after early bedtime' },
    { steps: 10100, sleep: 7.3, sq: 4, hr: 62, active: 55, water: 2.6, energy: 4, note: 'Evening run with steady recovery' },
    { steps: 8400, sleep: 7.5, sq: 4, hr: 63, active: 40, water: 2.1, energy: 4, note: 'Focused desk day, took lunch walk' },
    { steps: 11200, sleep: 8.1, sq: 5, hr: 60, active: 65, water: 2.8, energy: 5, note: 'Weekend trail walk outdoors' },
    { steps: 7600, sleep: 7.9, sq: 4, hr: 61, active: 32, water: 2.4, energy: 4, note: 'Relaxed recovery Sunday' },

    { steps: 8900, sleep: 7.4, sq: 4, hr: 63, active: 44, water: 2.3, energy: 4, note: 'Good start to the week' },
    { steps: 9400, sleep: 7.2, sq: 4, hr: 64, active: 46, water: 2.2, energy: 4, note: 'Busy afternoon, late screen time' },
    { steps: 8100, sleep: 7.1, sq: 3, hr: 64, active: 38, water: 2.0, energy: 3, note: 'Slight afternoon dip around 3 PM' },
    { steps: 8700, sleep: 7.5, sq: 4, hr: 63, active: 45, water: 2.4, energy: 4, note: 'Switched to herbal tea after dinner' },
    { steps: 7800, sleep: 7.0, sq: 3, hr: 65, active: 34, water: 2.1, energy: 3, note: 'Long commute, fewer breaks' },
    { steps: 10400, sleep: 7.8, sq: 5, hr: 61, active: 58, water: 2.6, energy: 5, note: 'Long morning cycle ride' },
    { steps: 8200, sleep: 7.6, sq: 4, hr: 62, active: 36, water: 2.3, energy: 4, note: 'Meal prep and evening mobility' },

    { steps: 7500, sleep: 6.9, sq: 3, hr: 65, active: 32, water: 2.0, energy: 3, note: 'Project deadline week started' },
    { steps: 6800, sleep: 6.6, sq: 3, hr: 66, active: 26, water: 1.9, energy: 3, note: 'Sat at desk longer than usual' },
    { steps: 7200, sleep: 6.8, sq: 3, hr: 66, active: 30, water: 2.0, energy: 3, note: 'Quick 20-min evening walk helped' },
    { steps: 6400, sleep: 6.4, sq: 2, hr: 68, active: 22, water: 1.8, energy: 2, note: 'Short sleep, felt groggy mid-morning' },
    { steps: 7900, sleep: 7.1, sq: 4, hr: 65, active: 36, water: 2.2, energy: 4, note: 'Caught up a bit on rest' },
    { steps: 9600, sleep: 7.7, sq: 4, hr: 63, active: 50, water: 2.5, energy: 4, note: 'Saturday park walk' },
    { steps: 6900, sleep: 7.3, sq: 4, hr: 64, active: 28, water: 2.1, energy: 4, note: 'Quiet Sunday reading' },

    { steps: 5900, sleep: 6.3, sq: 2, hr: 68, active: 20, water: 1.7, energy: 2, note: 'Late night work session' },
    { steps: 5400, sleep: 6.1, sq: 2, hr: 69, active: 18, water: 1.6, energy: 2, note: 'Very low movement, skipped afternoon walk' },
    { steps: 6200, sleep: 6.4, sq: 3, hr: 68, active: 24, water: 1.9, energy: 3, note: 'Stretched between meetings' },
    { steps: 5700, sleep: 6.0, sq: 2, hr: 70, active: 19, water: 1.7, energy: 2, note: 'Woke up tired, relied on coffee' },
    { steps: 6600, sleep: 6.5, sq: 3, hr: 67, active: 26, water: 2.0, energy: 3, note: 'Walked 20 minutes after dinner' },
    { steps: 7400, sleep: 6.8, sq: 3, hr: 66, active: 34, water: 2.2, energy: 3, note: 'Slightly better rest and hydration' },
    { steps: 6100, sleep: 6.4, sq: 3, hr: 67, active: 25, water: 1.9, energy: 3, note: 'Ready to reset weekly routine' },
  ];

  const entries: SampleHealthRow[] = patternRows.map((row, idx) => {
    const dayOffset = patternRows.length - 1 - idx;
    const d = new Date(referenceDate);
    d.setDate(d.getDate() - dayOffset);
    return {
      date: formatIsoDate(d),
      steps: row.steps,
      sleepHours: row.sleep,
      sleepQuality: row.sq,
      heartRateBpm: row.hr,
      activeMinutes: row.active,
      waterLiters: row.water,
      energyLevel: row.energy,
      notes: row.note,
    };
  });

  const dateAt = (daysAgo: number) => {
    const d = new Date(referenceDate);
    d.setDate(d.getDate() - daysAgo);
    return formatIsoDate(d);
  };

  const habits: SampleHabitRow[] = [
    {
      id: 'sample_habit_walk',
      title: '20-minute outdoor walk',
      category: 'movement',
      targetDaysPerWeek: 5,
      completedDates: [13, 12, 11, 9, 8, 6, 4, 2, 1].map(dateAt),
    },
    {
      id: 'sample_habit_screens',
      title: 'Screens off 45 min before bed',
      category: 'sleep',
      targetDaysPerWeek: 6,
      completedDates: [13, 12, 10, 8, 7, 1].map(dateAt),
    },
    {
      id: 'sample_habit_hydration',
      title: 'Drink 2L water daily',
      category: 'hydration',
      targetDaysPerWeek: 7,
      completedDates: [13, 12, 11, 10, 9, 7, 5, 2, 1, 0].map(dateAt),
    },
    {
      id: 'sample_habit_breath',
      title: '10-minute afternoon reset break',
      category: 'mindfulness',
      targetDaysPerWeek: 5,
      completedDates: [12, 10, 8, 5, 2].map(dateAt),
    },
  ];

  return { entries, habits };
}
