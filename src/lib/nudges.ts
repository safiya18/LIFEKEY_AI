import type { Habit, HealthEntry, SmartNudge, UserProfile } from '../types';

export function computeGroundedNudges(
  entries: HealthEntry[],
  habits: Habit[],
  profile: UserProfile | null
): SmartNudge[] {
  if (entries.length === 0 && habits.length === 0) {
    return [];
  }

  const nudges: SmartNudge[] = [];
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const recent7 = sorted.slice(-7);
  const prior7 = sorted.slice(-14, -7);
  const stepGoal = profile?.dailyStepGoal ?? 8000;
  const sleepGoal = profile?.dailySleepGoalHours ?? 7.5;

  if (recent7.length >= 2) {
    const avgRecentSteps = Math.round(
      recent7.reduce((sum, e) => sum + e.steps, 0) / recent7.length
    );

    if (prior7.length >= 2) {
      const avgPriorSteps = Math.round(
        prior7.reduce((sum, e) => sum + e.steps, 0) / prior7.length
      );
      if (avgRecentSteps < avgPriorSteps * 0.88) {
        const dropPct = Math.round(((avgPriorSteps - avgRecentSteps) / avgPriorSteps) * 100);
        nudges.push({
          id: 'nudge_activity_drop',
          title: 'Daily movement has dipped this week',
          recommendation: `Try adding a brisk 15–20 minute walk after lunch or dinner to lift your daily average back toward ${stepGoal.toLocaleString()} steps.`,
          reason: `Your 7-day average (${avgRecentSteps.toLocaleString()} steps/day) is ${dropPct}% lower than the previous week (${avgPriorSteps.toLocaleString()} steps/day).`,
          priority: 'high',
          metricTag: 'Activity',
        });
      }
    } else if (avgRecentSteps < stepGoal * 0.8) {
      nudges.push({
        id: 'nudge_step_goal',
        title: 'Steps are below your daily target',
        recommendation: `Break up long sitting blocks with two 10-minute walks today to close the gap toward ${stepGoal.toLocaleString()} steps.`,
        reason: `Recent ${recent7.length}-day average is ${avgRecentSteps.toLocaleString()} steps against your ${stepGoal.toLocaleString()} target.`,
        priority: 'medium',
        metricTag: 'Steps',
      });
    }

    const avgRecentSleep = Number(
      (recent7.reduce((sum, e) => sum + e.sleepHours, 0) / recent7.length).toFixed(1)
    );
    if (prior7.length >= 2) {
      const avgPriorSleep = Number(
        (prior7.reduce((sum, e) => sum + e.sleepHours, 0) / prior7.length).toFixed(1)
      );
      if (avgRecentSleep < avgPriorSleep - 0.5) {
        nudges.push({
          id: 'nudge_sleep_drop',
          title: 'Sleep duration decreased compared to last week',
          recommendation: `Aim to start winding down 30 minutes earlier tonight so you can move back toward your ${sleepGoal}h sleep target.`,
          reason: `Average sleep fell from ${avgPriorSleep}h last week to ${avgRecentSleep}h over the last ${recent7.length} logged days.`,
          priority: 'high',
          metricTag: 'Sleep',
        });
      }
    } else if (avgRecentSleep < sleepGoal - 0.5) {
      nudges.push({
        id: 'nudge_sleep_target',
        title: 'Sleep is running shorter than your target',
        recommendation: `Keep a steady lights-out window tonight to gain back the ${Number((sleepGoal - avgRecentSleep).toFixed(1))}h nightly gap.`,
        reason: `Your recent average is ${avgRecentSleep}h per night versus your ${sleepGoal}h personal goal.`,
        priority: 'medium',
        metricTag: 'Sleep',
      });
    }

    const avgWater = Number(
      (recent7.reduce((sum, e) => sum + e.waterLiters, 0) / recent7.length).toFixed(1)
    );
    if (avgWater > 0 && avgWater < 2.0) {
      nudges.push({
        id: 'nudge_hydration',
        title: 'Hydration intake is slightly low',
        recommendation: 'Keep a glass of water near your workspace and drink one full glass before mid-afternoon.',
        reason: `Logged water intake averaged ${avgWater}L/day over your last ${recent7.length} entries.`,
        priority: 'low',
        metricTag: 'Hydration',
      });
    }

    const latest = sorted[sorted.length - 1];
    if (latest && latest.activeMinutes < 25) {
      nudges.push({
        id: 'nudge_inactive_day',
        title: 'Light active minutes on your latest log',
        recommendation: 'If you have been sitting for several hours, stand up for 5 minutes of mobility or a short outdoor walk.',
        reason: `Your ${latest.date} entry shows ${latest.activeMinutes} active minutes.`,
        priority: 'medium',
        metricTag: 'Movement',
      });
    }
  }

  // Habit consistency check
  const activeHabits = habits.filter((h) => h.isActive);
  if (activeHabits.length > 0) {
    const today = new Date();
    const last7Set = new Set<string>();
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      last7Set.add(
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      );
    }

    const lagging = activeHabits
      .map((h) => ({
        habit: h,
        count: h.completedDates.filter((d) => last7Set.has(d)).length,
      }))
      .sort((a, b) => a.count / a.habit.targetDaysPerWeek - b.count / b.habit.targetDaysPerWeek)[0];

    if (lagging && lagging.count < lagging.habit.targetDaysPerWeek) {
      nudges.push({
        id: `nudge_habit_${lagging.habit.id}`,
        title: `Check in on "${lagging.habit.title}"`,
        recommendation: 'Pair this habit with an existing daily anchor—like right after morning coffee or lunch—to rebuild momentum.',
        reason: `Completed ${lagging.count} of ${lagging.habit.targetDaysPerWeek} target days in the past 7 days.`,
        priority: 'medium',
        metricTag: 'Habits',
      });
    }
  }

  return nudges.slice(0, 4);
}
