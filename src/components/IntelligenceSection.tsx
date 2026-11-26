import React, { useMemo, useState } from 'react';
import { RefreshCw, Send } from 'lucide-react';
import { saveAiInsight } from '../lib/dataService';
import type {
  AiInsightSnapshot,
  Habit,
  HealthEntry,
  NavSection,
  UserProfile,
} from '../types';

export const IntelligenceSection: React.FC<{
  uid: string;
  entries: HealthEntry[];
  habits: Habit[];
  insights: AiInsightSnapshot[];
  profile: UserProfile | null;
  onNavigate: (section: NavSection) => void;
  onOpenLogModal: () => void;
}> = ({ uid, entries, habits, insights, profile, onNavigate, onOpenLogModal }) => {
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [qaHistory, setQaHistory] = useState<{ q: string; a: string }[]>([]);

  const latest = insights[0] || null;

  const permittedCategories = useMemo(() => {
    if (!profile || !profile.aiAnalysisEnabled) return [];
    const list: string[] = [];
    if (profile.shareSleepWithAi) list.push('Sleep');
    if (profile.shareActivityWithAi) list.push('Activity & Steps');
    if (profile.shareVitalsWithAi) list.push('Vitals & Hydration');
    if (profile.shareHabitsWithAi) list.push('Habits');
    return list;
  }, [profile]);

  const handleRunAnalysis = async () => {
    if (!profile) return;
    setError(null);
    setAnalyzing(true);
    try {
      const response = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userDisplayName: profile.displayName,
          entries: entries.slice(-45).map((e) => ({
            date: e.date,
            steps: e.steps,
            sleepHours: e.sleepHours,
            sleepQuality: e.sleepQuality,
            heartRateBpm: e.heartRateBpm,
            activeMinutes: e.activeMinutes,
            waterLiters: e.waterLiters,
            energyLevel: e.energyLevel,
            notes: e.notes,
            source: e.source,
          })),
          habits: habits.map((h) => ({
            title: h.title,
            category: h.category,
            targetDaysPerWeek: h.targetDaysPerWeek,
            completedDates: h.completedDates,
          })),
          permissions: {
            aiAnalysisEnabled: profile.aiAnalysisEnabled,
            shareSleepWithAi: profile.shareSleepWithAi,
            shareActivityWithAi: profile.shareActivityWithAi,
            shareHabitsWithAi: profile.shareHabitsWithAi,
            shareVitalsWithAi: profile.shareVitalsWithAi,
            dailyStepGoal: profile.dailyStepGoal,
            dailySleepGoalHours: profile.dailySleepGoalHours,
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Analysis failed.');
      }

      await saveAiInsight(uid, {
        summary: data.summary,
        dataWindowLabel: data.dataWindowLabel,
        patterns: data.patterns,
        nudges: data.nudges,
        dataSourcesUsed: data.dataSourcesUsed,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate AI insights right now.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAskQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || !profile) return;
    const qText = question.trim();
    setAsking(true);
    setError(null);
    try {
      const response = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: qText,
          entries: entries.slice(-45),
          habits: habits.map((h) => ({
            title: h.title,
            category: h.category,
            targetDaysPerWeek: h.targetDaysPerWeek,
            completedDates: h.completedDates,
          })),
          permissions: {
            aiAnalysisEnabled: profile.aiAnalysisEnabled,
            shareSleepWithAi: profile.shareSleepWithAi,
            shareActivityWithAi: profile.shareActivityWithAi,
            shareHabitsWithAi: profile.shareHabitsWithAi,
            shareVitalsWithAi: profile.shareVitalsWithAi,
            dailyStepGoal: profile.dailyStepGoal,
            dailySleepGoalHours: profile.dailySleepGoalHours,
          },
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Unable to answer question.');
      }
      setQaHistory((prev) => [{ q: qText, a: data.answer }, ...prev]);
      setQuestion('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to query Gemini AI.');
    } finally {
      setAsking(false);
    }
  };

  const canAnalyze =
    Boolean(profile?.aiAnalysisEnabled) &&
    permittedCategories.length > 0 &&
    (entries.length > 0 || habits.length > 0);

  return (
    <div className="space-y-6">
      {/* Control Header */}
      <div className="bg-white border border-[#E4E7E4] rounded-xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="text-lg font-semibold text-[#141C18]">
              AI Health & Lifestyle Intelligence
            </h2>
            <p className="mt-1 text-sm text-[#526058] leading-relaxed">
              Google Gemini analyzes only the categories you permit to identify sleeping shifts, activity trends, habit patterns, and simple everyday adjustments.
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-[#526058]">
              <span>
                Permitted data:{' '}
                <strong className="font-medium text-[#141C18]">
                  {!profile?.aiAnalysisEnabled
                    ? 'Paused by you'
                    : permittedCategories.length > 0
                      ? permittedCategories.join(' · ')
                      : 'None enabled'}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onNavigate('privacy')}
                className="text-[#1F6E4A] hover:underline font-medium"
              >
                Adjust permissions
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleRunAnalysis}
              disabled={!canAnalyze || analyzing}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1F6E4A] rounded-lg hover:bg-[#195A3C] disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <RefreshCw className={`w-4 h-4 ${analyzing ? 'animate-spin' : ''}`} />
              {analyzing ? 'Analyzing Your Data...' : 'Generate Fresh Insights'}
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 p-3 text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
            {error}
          </div>
        )}

        {!profile?.aiAnalysisEnabled && (
          <div className="mt-4 p-4 bg-[#FAFBF9] border border-[#E4E7E4] rounded-lg text-sm text-[#526058]">
            AI analysis is paused in your Privacy & Data Ownership settings. Your personal records stay private in your account until you opt back in.
          </div>
        )}

        {profile?.aiAnalysisEnabled && entries.length === 0 && habits.length === 0 && (
          <div className="mt-4 p-4 bg-[#FAFBF9] border border-[#E4E7E4] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-[#526058]">
              Add at least one health check-in or habit so Gemini has real personal data to analyze.
            </p>
            <button
              type="button"
              onClick={onOpenLogModal}
              className="px-3.5 py-2 text-xs font-medium text-white bg-[#1F6E4A] rounded-lg hover:bg-[#195A3C] whitespace-nowrap shrink-0"
            >
              Log Today&apos;s Data
            </button>
          </div>
        )}
      </div>

      {/* Latest Gemini Analysis Output */}
      {latest ? (
        <div className="space-y-6">
          {/* Plain-Language Overview */}
          <div className="bg-white border border-[#E4E7E4] rounded-xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#526058] pb-3 border-b border-[#EEF1EE]">
              <span>Analysis Window · {latest.dataWindowLabel}</span>
              <span>Categories used: {latest.dataSourcesUsed.join(' · ')}</span>
            </div>
            <p className="mt-4 text-base text-[#141C18] leading-relaxed">{latest.summary}</p>
          </div>

          {/* Patterns Identified */}
          <div>
            <h3 className="text-sm font-semibold text-[#141C18] mb-3">
              Patterns Identified in Your Data
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {latest.patterns.map((pattern, idx) => (
                <div
                  key={`${pattern.title}-${idx}`}
                  className="bg-white border border-[#E4E7E4] rounded-xl p-5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#526058]">{pattern.area}</span>
                    <span
                      className={
                        pattern.trend === 'improving'
                          ? 'text-[#1F6E4A] font-medium'
                          : pattern.trend === 'attention'
                            ? 'text-[#B45309] font-medium'
                            : 'text-[#37433D] font-medium'
                      }
                    >
                      {pattern.trend === 'improving'
                        ? 'Improving'
                        : pattern.trend === 'attention'
                          ? 'Needs Attention'
                          : 'Steady'}
                    </span>
                  </div>
                  <h4 className="mt-2 text-base font-semibold text-[#141C18]">{pattern.title}</h4>
                  <p className="mt-2 text-sm text-[#37433D] leading-relaxed">
                    {pattern.explanation}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Personalized Smart Nudges */}
          <div className="bg-white border border-[#E4E7E4] rounded-xl p-5 sm:p-6">
            <h3 className="text-base font-semibold text-[#141C18]">
              Actionable Nudges for This Week
            </h3>
            <p className="mt-1 text-xs text-[#526058]">
              Every recommendation below is tied to an observation in your logged records.
            </p>
            <div className="mt-4 divide-y divide-[#EEF1EE]">
              {latest.nudges.map((nudge, idx) => (
                <div key={`${nudge.id}-${idx}`} className="py-4 first:pt-2 last:pb-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#1F6E4A]">{nudge.metricTag}</span>
                    <span className="text-[#526058] capitalize">{nudge.priority} priority</span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[#141C18]">{nudge.title}</p>
                  <p className="mt-1 text-sm text-[#37433D] leading-relaxed">
                    {nudge.recommendation}
                  </p>
                  <p className="mt-1.5 text-xs text-[#64736B]">Data basis: {nudge.reason}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        canAnalyze && (
          <div className="bg-white border border-[#E4E7E4] rounded-xl p-8 text-center">
            <p className="text-sm text-[#526058]">
              Your data is ready. Click <strong className="text-[#141C18]">Generate Fresh Insights</strong> above to run your first Gemini intelligence synthesis.
            </p>
          </div>
        )
      )}

      {/* Ask About Your Personal Data */}
      <div className="bg-white border border-[#E4E7E4] rounded-xl p-5 sm:p-6">
        <h3 className="text-base font-semibold text-[#141C18]">Ask About Your Patterns</h3>
        <p className="mt-1 text-xs text-[#526058]">
          Ask plain-language questions grounded strictly in your permitted data (e.g., &ldquo;How did my sleep affect my energy last week?&rdquo;).
        </p>

        <form onSubmit={handleAskQuestion} className="mt-4 flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={!canAnalyze || asking}
            placeholder="Ask a question about your sleep, steps, habits, or energy..."
            className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-[#D7DDD8] rounded-lg focus:outline-none focus:border-[#1F6E4A] disabled:bg-[#F4F6F4]"
          />
          <button
            type="submit"
            disabled={!canAnalyze || asking || !question.trim()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#141C18] rounded-lg hover:bg-[#27332C] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            {asking ? 'Thinking...' : 'Ask Gemini'}
          </button>
        </form>

        {qaHistory.length > 0 && (
          <div className="mt-5 divide-y divide-[#EEF1EE]">
            {qaHistory.map((item, idx) => (
              <div key={idx} className="py-3.5 first:pt-0 last:pb-0">
                <p className="text-xs font-medium text-[#526058]">You asked: {item.q}</p>
                <p className="mt-1.5 text-sm text-[#141C18] leading-relaxed whitespace-pre-line">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
