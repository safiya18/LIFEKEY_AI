import React, { useMemo, useState } from 'react';
import type { HealthEntry, TimeRange, UserProfile } from '../types';

export type MetricKey = 'steps' | 'sleepHours' | 'heartRateBpm' | 'activeMinutes' | 'waterLiters';

interface ChartPoint {
  label: string;
  fullLabel: string;
  value: number;
  count: number;
  sourceNote: string;
}

const METRIC_META: Record<
  MetricKey,
  { label: string; unit: string; color: string; format: (v: number) => string }
> = {
  steps: {
    label: 'Daily Steps',
    unit: 'steps',
    color: '#1F6E4A',
    format: (v) => Math.round(v).toLocaleString(),
  },
  sleepHours: {
    label: 'Sleep Duration',
    unit: 'hrs',
    color: '#2D6A4F',
    format: (v) => `${v.toFixed(1)}h`,
  },
  heartRateBpm: {
    label: 'Resting Heart Rate',
    unit: 'bpm',
    color: '#3F6251',
    format: (v) => `${Math.round(v)} bpm`,
  },
  activeMinutes: {
    label: 'Active Minutes',
    unit: 'min',
    color: '#1F6E4A',
    format: (v) => `${Math.round(v)} min`,
  },
  waterLiters: {
    label: 'Hydration',
    unit: 'L',
    color: '#347457',
    format: (v) => `${v.toFixed(1)} L`,
  },
};

function formatShortDate(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getWeekStartIso(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay();
  const diff = dt.getDate() - day + (day === 0 ? -6 : 1);
  dt.setDate(diff);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export const HealthTrendChart: React.FC<{
  entries: HealthEntry[];
  timeRange: TimeRange;
  profile: UserProfile | null;
}> = ({ entries, timeRange, profile }) => {
  const [metric, setMetric] = useState<MetricKey>('steps');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const meta = METRIC_META[metric];

  const points: ChartPoint[] = useMemo(() => {
    const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
    if (sorted.length === 0) return [];

    if (timeRange === 'daily') {
      return sorted.slice(-10).map((e) => ({
        label: formatShortDate(e.date),
        fullLabel: e.date,
        value: Number(e[metric] ?? 0),
        count: 1,
        sourceNote: e.source === 'sample' ? 'Sample entry' : 'Manual entry',
      }));
    }

    if (timeRange === 'weekly') {
      const buckets = new Map<string, HealthEntry[]>();
      for (const e of sorted) {
        const wk = getWeekStartIso(e.date);
        const list = buckets.get(wk) || [];
        list.push(e);
        buckets.set(wk, list);
      }
      return Array.from(buckets.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-8)
        .map(([wk, rows]) => {
          const avg = rows.reduce((s, r) => s + Number(r[metric] ?? 0), 0) / rows.length;
          return {
            label: `Wk ${formatShortDate(wk)}`,
            fullLabel: `Week of ${formatShortDate(wk)} (${rows.length} days)`,
            value: avg,
            count: rows.length,
            sourceNote: `Average over ${rows.length} logged day${rows.length === 1 ? '' : 's'}`,
          };
        });
    }

    // Monthly view: show up to 30 daily points or grouped by month if > 35 entries
    if (sorted.length <= 35) {
      return sorted.slice(-30).map((e) => ({
        label: formatShortDate(e.date),
        fullLabel: e.date,
        value: Number(e[metric] ?? 0),
        count: 1,
        sourceNote: e.source === 'sample' ? 'Sample entry' : 'Manual entry',
      }));
    }

    const monthBuckets = new Map<string, HealthEntry[]>();
    for (const e of sorted) {
      const ym = e.date.slice(0, 7);
      const list = monthBuckets.get(ym) || [];
      list.push(e);
      monthBuckets.set(ym, list);
    }
    return Array.from(monthBuckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([ym, rows]) => {
        const avg = rows.reduce((s, r) => s + Number(r[metric] ?? 0), 0) / rows.length;
        return {
          label: ym,
          fullLabel: `${ym} (${rows.length} days)`,
          value: avg,
          count: rows.length,
          sourceNote: `Monthly average (${rows.length} entries)`,
        };
      });
  }, [entries, metric, timeRange]);

  const goalValue = useMemo(() => {
    if (metric === 'steps') return profile?.dailyStepGoal ?? 8000;
    if (metric === 'sleepHours') return profile?.dailySleepGoalHours ?? 7.5;
    if (metric === 'activeMinutes') return 30;
    if (metric === 'waterLiters') return 2.2;
    return null;
  }, [metric, profile]);

  const chartDimensions = { width: 760, height: 240, padLeft: 48, padRight: 20, padTop: 18, padBottom: 32 };
  const plotW = chartDimensions.width - chartDimensions.padLeft - chartDimensions.padRight;
  const plotH = chartDimensions.height - chartDimensions.padTop - chartDimensions.padBottom;

  const { minVal, maxVal } = useMemo(() => {
    const vals = points.map((p) => p.value);
    if (goalValue !== null) vals.push(goalValue);
    if (vals.length === 0) return { minVal: 0, maxVal: 100 };
    const rawMin = Math.min(...vals);
    const rawMax = Math.max(...vals);
    if (metric === 'heartRateBpm') {
      return {
        minVal: Math.max(30, Math.floor((rawMin - 6) / 5) * 5),
        maxVal: Math.ceil((rawMax + 6) / 5) * 5,
      };
    }
    const top = rawMax <= 0 ? 10 : rawMax * 1.15;
    return { minVal: 0, maxVal: top };
  }, [points, goalValue, metric]);

  const getX = (index: number) => {
    if (points.length <= 1) return chartDimensions.padLeft + plotW / 2;
    return chartDimensions.padLeft + (index / (points.length - 1)) * plotW;
  };

  const getY = (val: number) => {
    const ratio = (val - minVal) / (maxVal - minVal || 1);
    return chartDimensions.padTop + plotH - ratio * plotH;
  };

  const linePath = useMemo(() => {
    if (points.length === 0) return '';
    return points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.value).toFixed(1)}`)
      .join(' ');
  }, [points, minVal, maxVal]);

  const areaPath = useMemo(() => {
    if (points.length < 2) return '';
    const baseY = chartDimensions.padTop + plotH;
    const firstX = getX(0).toFixed(1);
    const lastX = getX(points.length - 1).toFixed(1);
    return `${linePath} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;
  }, [linePath, points.length, plotH]);

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1] ?? null;

  return (
    <div className="bg-white border border-[#E4E7E4] rounded-xl p-5 sm:p-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-[#EEF1EE]">
        <div>
          <h2 className="text-base font-semibold text-[#141C18]">{meta.label} Trend</h2>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#526058]">
            <span>
              {timeRange === 'daily'
                ? 'Daily view (up to 10 days)'
                : timeRange === 'weekly'
                  ? 'Weekly averages'
                  : '30-day progression'}
            </span>
            {activePoint && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-[#141C18] font-medium">
                  {activePoint.fullLabel}: {meta.format(activePoint.value)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activePoint.sourceNote}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F2F4F2] rounded-lg">
          {(Object.keys(METRIC_META) as MetricKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setMetric(key);
                setHoveredIdx(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                metric === key
                  ? 'bg-white text-[#141C18] shadow-xs'
                  : 'text-[#526058] hover:text-[#141C18]'
              }`}
            >
              {METRIC_META[key].label}
            </button>
          ))}
        </div>
      </div>

      {points.length === 0 ? (
        <div className="py-16 text-center text-sm text-[#526058]">
          No entries logged yet. Log your first day or load sample data to inspect trends.
        </div>
      ) : (
        <div className="mt-4 relative">
          <svg
            viewBox={`0 0 ${chartDimensions.width} ${chartDimensions.height}`}
            className="w-full h-auto overflow-visible select-none"
            role="img"
            aria-label={`${meta.label} trend chart`}
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <defs>
              <linearGradient id="lifekeyAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1F6E4A" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#1F6E4A" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const y = chartDimensions.padTop + plotH * (1 - t);
              const val = minVal + (maxVal - minVal) * t;
              return (
                <g key={t}>
                  <line
                    x1={chartDimensions.padLeft}
                    x2={chartDimensions.width - chartDimensions.padRight}
                    y1={y}
                    y2={y}
                    stroke="#EEF1EE"
                    strokeWidth="1"
                  />
                  <text
                    x={chartDimensions.padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-[#6E7C74] text-[10px] font-mono tabular-nums"
                  >
                    {metric === 'sleepHours' || metric === 'waterLiters'
                      ? val.toFixed(1)
                      : Math.round(val).toLocaleString()}
                  </text>
                </g>
              );
            })}

            {/* Goal target line */}
            {goalValue !== null && (
              <g>
                <line
                  x1={chartDimensions.padLeft}
                  x2={chartDimensions.width - chartDimensions.padRight}
                  y1={getY(goalValue)}
                  y2={getY(goalValue)}
                  stroke="#1F6E4A"
                  strokeOpacity="0.45"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <text
                  x={chartDimensions.width - chartDimensions.padRight}
                  y={getY(goalValue) - 5}
                  textAnchor="end"
                  className="fill-[#1F6E4A] text-[10px] font-mono tabular-nums"
                >
                  Target {meta.format(goalValue)}
                </text>
              </g>
            )}

            {/* Area & Line */}
            {areaPath && <path d={areaPath} fill="url(#lifekeyAreaGrad)" />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke="#1F6E4A"
                strokeWidth="2.25"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Interactive Hover Guides & Points */}
            {points.map((p, idx) => {
              const cx = getX(idx);
              const cy = getY(p.value);
              const isSelected =
                hoveredIdx === idx || (hoveredIdx === null && idx === points.length - 1);
              const showXLabel =
                points.length <= 10 ||
                idx === 0 ||
                idx === points.length - 1 ||
                idx % Math.ceil(points.length / 6) === 0;

              return (
                <g key={`${p.fullLabel}-${idx}`}>
                  {isSelected && (
                    <line
                      x1={cx}
                      x2={cx}
                      y1={chartDimensions.padTop}
                      y2={chartDimensions.padTop + plotH}
                      stroke="#1F6E4A"
                      strokeOpacity="0.22"
                      strokeWidth="1"
                    />
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 4.5 : 3}
                    fill={isSelected ? '#1F6E4A' : '#FFFFFF'}
                    stroke="#1F6E4A"
                    strokeWidth="2"
                  />
                  {showXLabel && (
                    <text
                      x={cx}
                      y={chartDimensions.height - 8}
                      textAnchor="middle"
                      className="fill-[#6E7C74] text-[10px] font-mono tabular-nums"
                    >
                      {p.label}
                    </text>
                  )}
                  <rect
                    x={cx - Math.max(12, plotW / Math.max(points.length, 1) / 2)}
                    y={chartDimensions.padTop}
                    width={Math.max(24, plotW / Math.max(points.length, 1))}
                    height={plotH}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(idx)}
                  />
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
};

export const SleepEnergyBarChart: React.FC<{ entries: HealthEntry[] }> = ({ entries }) => {
  const recent = useMemo(
    () => [...entries].sort((a, b) => a.date.localeCompare(b.date)).slice(-7),
    [entries]
  );

  return (
    <div className="bg-white border border-[#E4E7E4] rounded-xl p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-[#EEF1EE]">
        <div>
          <h3 className="text-base font-semibold text-[#141C18]">Sleep & Next-Day Energy</h3>
          <p className="mt-1 text-xs text-[#526058]">
            Last {recent.length} logged days comparing hours slept with self-rated energy (1–5)
          </p>
        </div>
      </div>

      {recent.length === 0 ? (
        <div className="py-12 text-center text-sm text-[#526058]">
          Log sleep and energy ratings to compare how rest impacts your daily energy.
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {recent.map((e) => {
            const sleepPct = Math.min(100, Math.round((e.sleepHours / 10) * 100));
            return (
              <div key={e.id} className="grid grid-cols-12 items-center gap-3 text-xs">
                <div className="col-span-3 sm:col-span-2 font-mono tabular-nums text-[#526058]">
                  {formatShortDate(e.date)}
                </div>
                <div className="col-span-6 sm:col-span-7">
                  <div className="h-2.5 w-full bg-[#F0F3F1] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        e.sleepHours >= 7 ? 'bg-[#1F6E4A]' : 'bg-[#B45309]'
                      }`}
                      style={{ width: `${sleepPct}%` }}
                    />
                  </div>
                </div>
                <div className="col-span-3 text-right font-mono tabular-nums text-[#141C18]">
                  {e.sleepHours.toFixed(1)}h · E{e.energyLevel}/5
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
