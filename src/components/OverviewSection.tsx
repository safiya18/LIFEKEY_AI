import React, { useMemo, useState } from 'react';
import { ArrowRight, Edit3, Plus, Trash2 } from 'lucide-react';
import { HealthTrendChart, SleepEnergyBarChart } from './HealthCharts';
import { computeGroundedNudges } from '../lib/nudges';
import type {
  AiInsightSnapshot,
  Habit,
  HealthEntry,
  NavSection,
  TimeRange,
  UserProfile,
} from '../types';

export const OverviewSection: React.FC<{
  entries: HealthEntry[];
  habits: Habit[];
  insights: AiInsightSnapshot[];
  profile: UserProfile | null;
  loading: boolean;
  onOpenLogModal: (entry?: HealthEntry) => void;
  onDeleteEntry: (entryId: string) => Promise<void>;
  onLoadSampleData: () => Promise<void>;
  onClearSampleData: () => Promise<void>;
  onNavigate: (section: NavSection) => void;
}> = ({
  entries,
  habits,
  insights,
  profile,
  loading,
  onOpenLogModal,
  onDeleteEntry,
  onLoadSampleData,
  onClearSampleData,
  onNavigate,
}) => {
  const [timeRange, setTimeRange] = useState<TimeRange>('daily');
  const [busySample, setBusySample] = useState(false);

  const hasSampleData = useMemo(
    () => entries.some((e) => e.source === 'sample') || habits.some((h) => h.source === 'sample'),
    [entries, habits]
  );

  const windowEntries = useMemo(() => {
    const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
    if (timeRange === 'daily') return sorted.slice(-1);
    if (timeRange === 'weekly') return sorted.slice(-7);
    return sorted.slice(-30);
  }, [entries, timeRange]);

  const previousWindowEntries = useMemo(() => {
    const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
    if (timeRange === 'daily') return sorted.slice(-2, -1);
    if (timeRange === 'weekly') return sorted.slice(-14, -7);
    return sorted.slice(-60, -30);
  }, [entries, timeRange]);

  const metrics = useMemo(() => {
    if (windowEntries.length === 0) return null;
    const avg = (list: HealthEntry[], key: keyof HealthEntry) =>
      list.reduce((s, r) => s + Number(r[key] ?? 0), 0) / list.length;

    const steps = avg(windowEntries, 'steps');
    const sleep = avg(windowEntries, 'sleepHours');
    const hr = avg(windowEntries, 'heartRateBpm');
    const active = avg(windowEntries, 'activeMinutes');

    const prevSteps = previousWindowEntries.length ? avg(previousWindowEntries, 'steps') : null;
    const prevSleep = previousWindowEntries.length ? avg(previousWindowEntries, 'sleepHours') : null;
    const prevHr = previousWindowEntries.length ? avg(previousWindowEntries, 'heartRateBpm') : null;
    const prevActive = previousWindowEntries.length
      ? avg(previousWindowEntries, 'activeMinutes')
      : null;

    return { steps, sleep, hr, active, prevSteps, prevSleep, prevHr, prevActive };
  }, [windowEntries, previousWindowEntries]);

  const latestInsight = insights[0] || null;
  const activeNudges = useMemo(() => {
    if (latestInsight && latestInsight.nudges.length > 0) {
      return latestInsight.nudges.slice(0, 3);
    }
    return computeGroundedNudges(entries, habits, profile).slice(0, 3);
  }, [latestInsight, entries, habits, profile]);

  const recentTableRows = useMemo(
    () => [...entries].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8),
    [entries]
  );

  const handleLoadSample = async () => {
    setBusySample(true);
    try {
      await onLoadSampleData();
    } finally {
      setBusySample(false);
    }
  };

  const handleClearSample = async () => {
    setBusySample(true);
    try {
      await onClearSampleData();
    } finally {
      setBusySample(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 bg-white border border-[#E4E7E4] rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-72 bg-white border border-[#E4E7E4] rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Sample data transparency banner */}
      {hasSampleData && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 bg-[#F0F4F1] border border-[#DCE5DF] rounded-xl text-xs text-[#2D4337]">
          <div>
            <span className="font-semibold text-[#141C18]">Sample dataset active</span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>
              Entries labelled &ldquo;Sample&rdquo; are demonstration records so you can explore real trends and Gemini analysis. Manual entries are never overwritten.
            </span>
          </div>
          <button
            type="button"
            disabled={busySample}
            onClick={handleClearSample}
            className="px-3 py-1.5 font-medium text-[#141C18] bg-white border border-[#D4DDD7] rounded-lg hover:bg-[#F7F8F7] transition-colors whitespace-nowrap shrink-0"
          >
            {busySample ? 'Clearing...' : 'Clear Sample Data'}
          </button>
        </div>
      )}

      {/* Empty State */}
      {entries.length === 0 ? (
        <div className="bg-white border border-[#E4E7E4] rounded-xl p-8 sm:p-10 text-center">
          <h2 className="text-xl font-semibold text-[#141C18] text-balance">
            Your personal intelligence workspace is ready
          </h2>
          <p className="mt-2 max-w-xl mx-auto text-sm text-[#526058] leading-relaxed">
            LIFEKEY AI brings together your daily movement, sleep, vitals, and habits to spot real patterns. Start by logging today&apos;s metrics manually, or load a clearly labelled 28-day sample dataset to test the full analytics and Gemini intelligence engine.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onOpenLogModal()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1F6E4A] rounded-lg hover:bg-[#195A3C] transition-colors"
            >
              <Plus className="w-4 h-4" />
              Log First Health Entry
            </button>
            <button
              type="button"
              disabled={busySample}
              onClick={handleLoadSample}
              className="px-4 py-2.5 text-sm font-medium text-[#141C18] bg-[#F2F4F2] rounded-lg hover:bg-[#E7ECE8] transition-colors"
            >
              {busySample ? 'Loading Sample Data...' : 'Load Sample Dataset (28 Days)'}
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Timeframe Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#141C18]">Personal Snapshot</h2>
              <p className="text-xs text-[#526058]">
                {timeRange === 'daily'
                  ? `Latest check-in (${windowEntries[0]?.date || '—'})`
                  : timeRange === 'weekly'
                    ? `7-day rolling average (${windowEntries.length} logged days)`
                    : `30-day rolling average (${windowEntries.length} logged days)`}
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#EAEFEA] rounded-lg self-start sm:self-auto">
              {(['daily', 'weekly', 'monthly'] as TimeRange[]).map((range) => (
                <button
                  key={range}
                  type="button"
                  onClick={() => setTimeRange(range)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 ${
                    timeRange === range
                      ? 'bg-white text-[#141C18] shadow-xs'
                      : 'text-[#526058] hover:text-[#141C18]'
                  }`}
                >
                  {range}
                </button>
              ))}
            </div>
          </div>

          {/* 4-column KPI Strip */}
          {metrics && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <KpiTile
                label="Steps"
                value={Math.round(metrics.steps).toLocaleString()}
                unit="steps/day"
                delta={
                  metrics.prevSteps !== null
                    ? `${metrics.steps >= metrics.prevSteps ? '+' : ''}${Math.round(metrics.steps - metrics.prevSteps).toLocaleString()} vs prior`
                    : `Goal ${(profile?.dailyStepGoal ?? 8000).toLocaleString()}`
                }
                statusText={
                  metrics.steps >= (profile?.dailyStepGoal ?? 8000) ? 'On Track' : 'Below Goal'
                }
                positive={metrics.steps >= (profile?.dailyStepGoal ?? 8000)}
              />
              <KpiTile
                label="Sleep Duration"
                value={metrics.sleep.toFixed(1)}
                unit="hrs/night"
                delta={
                  metrics.prevSleep !== null
                    ? `${metrics.sleep >= metrics.prevSleep ? '+' : ''}${(metrics.sleep - metrics.prevSleep).toFixed(1)}h vs prior`
                    : `Goal ${(profile?.dailySleepGoalHours ?? 7.5).toFixed(1)}h`
                }
                statusText={
                  metrics.sleep >= (profile?.dailySleepGoalHours ?? 7.5) - 0.3
                    ? 'Restorative'
                    : 'Needs Rest'
                }
                positive={metrics.sleep >= (profile?.dailySleepGoalHours ?? 7.5) - 0.3}
              />
              <KpiTile
                label="Resting Heart Rate"
                value={String(Math.round(metrics.hr))}
                unit="bpm"
                delta={
                  metrics.prevHr !== null
                    ? `${metrics.hr >= metrics.prevHr ? '+' : ''}${Math.round(metrics.hr - metrics.prevHr)} bpm vs prior`
                    : 'Normal resting range'
                }
                statusText={metrics.hr <= 75 ? 'Steady' : 'Elevated'}
                positive={metrics.hr <= 75}
              />
              <KpiTile
                label="Active Movement"
                value={String(Math.round(metrics.active))}
                unit="min/day"
                delta={
                  metrics.prevActive !== null
                    ? `${metrics.active >= metrics.prevActive ? '+' : ''}${Math.round(metrics.active - metrics.prevActive)} min vs prior`
                    : 'Target 30 min/day'
                }
                statusText={metrics.active >= 30 ? 'Active' : 'Light'}
                positive={metrics.active >= 30}
              />
            </div>
          )}

          {/* Main Interactive Trend Chart */}
          <HealthTrendChart entries={entries} timeRange={timeRange} profile={profile} />

          {/* Split Row: Smart Nudges + Sleep/Energy Correlation */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-6 bg-white border border-[#E4E7E4] rounded-xl p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#EEF1EE]">
                  <div>
                    <h3 className="text-base font-semibold text-[#141C18]">
                      Smart Nudges & Next Steps
                    </h3>
                    <p className="mt-1 text-xs text-[#526058]">
                      {latestInsight
                        ? 'Personalized from your latest Gemini intelligence run'
                        : 'Computed directly from your recent logged trends'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('intelligence')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1F6E4A] hover:text-[#165236] whitespace-nowrap shrink-0"
                  >
                    Full AI Analysis
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {activeNudges.length === 0 ? (
                  <p className="py-8 text-sm text-[#526058]">
                    Log at least two days of data to surface tailored nudges based on real shifts in your routine.
                  </p>
                ) : (
                  <div className="divide-y divide-[#EEF1EE]">
                    {activeNudges.map((nudge) => (
                      <div key={nudge.id} className="py-4 first:pt-4 last:pb-1">
                        <div className="flex items-center justify-between gap-2 text-xs text-[#526058]">
                          <span className="font-medium text-[#1F6E4A]">{nudge.metricTag}</span>
                          <span>
                            {nudge.priority === 'high'
                              ? 'Priority Focus'
                              : nudge.priority === 'medium'
                                ? 'Suggested'
                                : 'Routine Tip'}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-medium text-[#141C18]">{nudge.title}</p>
                        <p className="mt-1 text-sm text-[#37433D] leading-relaxed">
                          {nudge.recommendation}
                        </p>
                        <p className="mt-1.5 text-xs text-[#64736B]">Observed: {nudge.reason}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-6">
              <SleepEnergyBarChart entries={entries} />
            </div>
          </div>

          {/* Recent Daily Check-Ins Table */}
          <div className="bg-white border border-[#E4E7E4] rounded-xl overflow-hidden">
            <div className="px-5 sm:px-6 py-4 border-b border-[#EEF1EE] flex items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-[#141C18]">Recent Health Check-Ins</h3>
                <p className="text-xs text-[#526058]">
                  Edit or delete any individual entry anytime
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenLogModal()}
                className="px-3 py-1.5 text-xs font-medium text-[#1F6E4A] bg-[#EAF4EE] rounded-lg hover:bg-[#DDEEE4] transition-colors whitespace-nowrap shrink-0"
              >
                Add Entry
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EEF1EE] text-xs font-medium text-[#526058] bg-[#FAFBF9]">
                    <th className="py-3 px-5">Date</th>
                    <th className="py-3 px-4 text-right">Steps</th>
                    <th className="py-3 px-4 text-right">Sleep</th>
                    <th className="py-3 px-4 text-right">Resting HR</th>
                    <th className="py-3 px-4 text-right">Active</th>
                    <th className="py-3 px-4 text-right">Water</th>
                    <th className="py-3 px-4">Source</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1EE] text-sm">
                  {recentTableRows.map((row) => (
                    <tr key={row.id} className="hover:bg-[#FAFBF9] transition-colors">
                      <td className="py-3 px-5 font-mono tabular-nums text-xs text-[#141C18]">
                        {row.date}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#141C18]">
                        {row.steps.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#141C18]">
                        {row.sleepHours.toFixed(1)}h
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#141C18]">
                        {row.heartRateBpm} bpm
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#141C18]">
                        {row.activeMinutes}m
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#141C18]">
                        {row.waterLiters.toFixed(1)}L
                      </td>
                      <td className="py-3 px-4 text-xs text-[#526058]">
                        {row.source === 'sample' ? 'Sample' : 'Manual'}
                      </td>
                      <td className="py-3 px-5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenLogModal(row)}
                            aria-label={`Edit entry ${row.date}`}
                            className="p-1.5 text-[#526058] hover:text-[#141C18] rounded-md hover:bg-[#EFF3F0] transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEntry(row.id)}
                            aria-label={`Delete entry ${row.date}`}
                            className="p-1.5 text-[#526058] hover:text-[#B91C1C] rounded-md hover:bg-[#FEF2F2] transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

const KpiTile: React.FC<{
  label: string;
  value: string;
  unit: string;
  delta: string;
  statusText: string;
  positive: boolean;
}> = ({ label, value, unit, delta, statusText, positive }) => (
  <div className="bg-white border border-[#E4E7E4] rounded-xl p-5">
    <div className="flex items-center justify-between gap-2 text-xs">
      <span className="font-medium text-[#526058]">{label}</span>
      <span className={positive ? 'text-[#1F6E4A] font-medium' : 'text-[#B45309] font-medium'}>
        {statusText}
      </span>
    </div>
    <div className="mt-3 flex items-baseline gap-1.5">
      <span className="text-2xl font-semibold text-[#141C18] font-mono tabular-nums tracking-tight">
        {value}
      </span>
      <span className="text-xs text-[#526058]">{unit}</span>
    </div>
    <p className="mt-2 text-xs font-mono tabular-nums text-[#64736B]">{delta}</p>
  </div>
);
