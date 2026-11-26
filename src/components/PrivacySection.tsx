import React, { useEffect, useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import { updateUserProfile } from '../lib/dataService';
import type { EmergencyProfile, Habit, HealthEntry, UserProfile } from '../types';

export const PrivacySection: React.FC<{
  uid: string;
  profile: UserProfile | null;
  entries: HealthEntry[];
  habits: Habit[];
  emergencyProfile: EmergencyProfile | null;
  onLoadSampleData: () => Promise<void>;
  onClearSampleData: () => Promise<void>;
  onDeleteAllPersonalData: () => Promise<void>;
}> = ({
  uid,
  profile,
  entries,
  habits,
  emergencyProfile,
  onLoadSampleData,
  onClearSampleData,
  onDeleteAllPersonalData,
}) => {
  const [stepGoal, setStepGoal] = useState(8000);
  const [sleepGoal, setSleepGoal] = useState(7.5);
  const [savingGoals, setSavingGoals] = useState(false);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setStepGoal(profile.dailyStepGoal);
      setSleepGoal(profile.dailySleepGoalHours);
    }
  }, [profile]);

  const toggleSetting = async (
    field:
      | 'aiAnalysisEnabled'
      | 'shareSleepWithAi'
      | 'shareActivityWithAi'
      | 'shareHabitsWithAi'
      | 'shareVitalsWithAi',
    nextVal: boolean
  ) => {
    setFeedback(null);
    await updateUserProfile(uid, { [field]: nextVal });
  };

  const handleSaveGoals = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingGoals(true);
    setFeedback(null);
    try {
      await updateUserProfile(uid, {
        dailyStepGoal: Math.max(500, Math.min(100000, Math.round(Number(stepGoal) || 8000))),
        dailySleepGoalHours: Math.max(3, Math.min(14, Number(Number(sleepGoal).toFixed(1)) || 7.5)),
      });
      setFeedback('Personal daily goals updated.');
    } finally {
      setSavingGoals(false);
    }
  };

  const handleExportJson = () => {
    const exportBundle = {
      exportedAt: new Date().toISOString(),
      account: {
        displayName: profile?.displayName,
        email: profile?.email,
        dailyStepGoal: profile?.dailyStepGoal,
        dailySleepGoalHours: profile?.dailySleepGoalHours,
      },
      healthEntries: entries,
      habits,
      emergencyMedicalIdentity: emergencyProfile,
    };
    const blob = new Blob([JSON.stringify(exportBundle, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lifekey-ai-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSampleAction = async (type: 'load' | 'clear') => {
    setBusyAction(type);
    setFeedback(null);
    try {
      if (type === 'load') {
        await onLoadSampleData();
        setFeedback('Clearly labelled 28-day sample dataset added without overwriting manual logs.');
      } else {
        await onClearSampleData();
        setFeedback('All sample records removed. Your manual logs remain intact.');
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleWipeAll = async () => {
    setBusyAction('wipe');
    setFeedback(null);
    try {
      await onDeleteAllPersonalData();
      setConfirmWipe(false);
      setFeedback('All personal entries, habits, AI snapshots, and emergency passes have been deleted.');
    } finally {
      setBusyAction(null);
    }
  };

  const sampleCount = entries.filter((e) => e.source === 'sample').length;
  const manualCount = entries.filter((e) => e.source === 'manual').length;

  return (
    <div className="space-y-6">
      {/* Transparency Overview */}
      <div className="bg-white border border-[#E4E7E4] rounded-xl p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-[#141C18]">Privacy & Data Ownership</h2>
        <p className="mt-1 text-sm text-[#526058] max-w-3xl leading-relaxed">
          You own everything stored in LIFEKEY AI. Your data is isolated to your signed-in account, never sold or shared publicly, and only analyzed by Google Gemini when you explicitly enable it below.
        </p>

        {feedback && (
          <div className="mt-4 p-3 text-xs text-[#141C18] bg-[#F0F4F1] border border-[#DCE5DF] rounded-lg">
            {feedback}
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4 pt-5 border-t border-[#EEF1EE] text-sm">
          <div>
            <p className="font-medium text-[#141C18]">What is collected</p>
            <p className="mt-1 text-xs text-[#526058] leading-relaxed">
              Only the daily health metrics, habits, and optional emergency details you manually enter or load as sample records.
            </p>
          </div>
          <div>
            <p className="font-medium text-[#141C18]">How Gemini AI uses it</p>
            <p className="mt-1 text-xs text-[#526058] leading-relaxed">
              When you click Generate Insights or Ask Gemini, only your enabled categories are sent to our server route to compute plain-language patterns.
            </p>
          </div>
          <div>
            <p className="font-medium text-[#141C18]">Your ownership rights</p>
            <p className="mt-1 text-xs text-[#526058] leading-relaxed">
              Edit or delete any entry, toggle off any AI data category, export a full JSON archive, or permanently wipe your account data anytime.
            </p>
          </div>
        </div>
      </div>

      {/* Granular AI Permissions + Personal Targets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-[#E4E7E4] rounded-xl p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-[#141C18]">AI Data-Sharing Permissions</h3>
            <p className="mt-1 text-xs text-[#526058]">
              Control exactly which categories Gemini AI is allowed to analyze.
            </p>
          </div>

          <div className="divide-y divide-[#EEF1EE]">
            <ToggleRow
              title="Enable Gemini Personal Intelligence"
              description="Master switch. Turn off to keep all data purely local to your dashboard without AI calls."
              checked={Boolean(profile?.aiAnalysisEnabled)}
              onChange={(v) => toggleSetting('aiAnalysisEnabled', v)}
            />
            <ToggleRow
              title="Include Sleep Duration & Quality"
              description="Allows AI to detect changes in sleep hours and rest consistency."
              checked={Boolean(profile?.shareSleepWithAi)}
              disabled={!profile?.aiAnalysisEnabled}
              onChange={(v) => toggleSetting('shareSleepWithAi', v)}
            />
            <ToggleRow
              title="Include Steps & Active Minutes"
              description="Allows AI to evaluate daily movement and weekly activity trends."
              checked={Boolean(profile?.shareActivityWithAi)}
              disabled={!profile?.aiAnalysisEnabled}
              onChange={(v) => toggleSetting('shareActivityWithAi', v)}
            />
            <ToggleRow
              title="Include Heart Rate, Hydration & Energy"
              description="Allows AI to correlate resting heart rate, water intake, and energy ratings."
              checked={Boolean(profile?.shareVitalsWithAi)}
              disabled={!profile?.aiAnalysisEnabled}
              onChange={(v) => toggleSetting('shareVitalsWithAi', v)}
            />
            <ToggleRow
              title="Include Habit Consistency"
              description="Allows AI to factor your custom habit check-offs into routine suggestions."
              checked={Boolean(profile?.shareHabitsWithAi)}
              disabled={!profile?.aiAnalysisEnabled}
              onChange={(v) => toggleSetting('shareHabitsWithAi', v)}
            />
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Personal Baseline Targets */}
          <form
            onSubmit={handleSaveGoals}
            className="bg-white border border-[#E4E7E4] rounded-xl p-5 sm:p-6 space-y-4"
          >
            <div>
              <h3 className="text-base font-semibold text-[#141C18]">Personal Targets</h3>
              <p className="mt-1 text-xs text-[#526058]">
                Customize your benchmark lines on charts and nudges.
              </p>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#37433D] mb-1.5">
                Daily Step Goal
              </label>
              <input
                type="number"
                min={500}
                max={100000}
                value={stepGoal}
                onChange={(e) => setStepGoal(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-[#D7DDD8] rounded-lg focus:outline-none focus:border-[#1F6E4A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#37433D] mb-1.5">
                Nightly Sleep Goal (hours)
              </label>
              <input
                type="number"
                step="0.5"
                min={3}
                max={14}
                value={sleepGoal}
                onChange={(e) => setSleepGoal(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-[#D7DDD8] rounded-lg focus:outline-none focus:border-[#1F6E4A]"
              />
            </div>
            <button
              type="submit"
              disabled={savingGoals}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1F6E4A] rounded-lg hover:bg-[#195A3C] disabled:opacity-50 transition-colors"
            >
              {savingGoals ? 'Saving...' : 'Save Targets'}
            </button>
          </form>

          {/* Data Lifecycle & Export */}
          <div className="bg-white border border-[#E4E7E4] rounded-xl p-5 sm:p-6 space-y-4">
            <div>
              <h3 className="text-base font-semibold text-[#141C18]">Data Storage & Export</h3>
              <p className="mt-1 text-xs font-mono tabular-nums text-[#526058]">
                {manualCount} manual · {sampleCount} sample · {habits.length} habits
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#141C18] bg-[#F2F4F2] rounded-lg hover:bg-[#E7ECE8] transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Export My Data (JSON)
              </button>

              {sampleCount === 0 ? (
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => handleSampleAction('load')}
                  className="px-3.5 py-2 text-xs font-medium text-[#1F6E4A] bg-[#EAF4EE] rounded-lg hover:bg-[#DDEEE4] disabled:opacity-50 transition-colors"
                >
                  {busyAction === 'load' ? 'Loading...' : 'Load Sample Dataset'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => handleSampleAction('clear')}
                  className="px-3.5 py-2 text-xs font-medium text-[#37433D] bg-[#F2F4F2] rounded-lg hover:bg-[#E7ECE8] disabled:opacity-50 transition-colors"
                >
                  {busyAction === 'clear' ? 'Removing...' : 'Clear Sample Data'}
                </button>
              )}
            </div>

            <div className="pt-3 border-t border-[#EEF1EE]">
              {!confirmWipe ? (
                <button
                  type="button"
                  onClick={() => setConfirmWipe(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B91C1C] hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete All Personal Data
                </button>
              ) : (
                <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg space-y-2.5">
                  <p className="text-xs text-[#991B1B]">
                    This permanently deletes all your health logs, habits, AI insight history, and emergency QR passes.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyAction === 'wipe'}
                      onClick={handleWipeAll}
                      className="px-3 py-1.5 text-xs font-medium text-white bg-[#B91C1C] rounded-md hover:bg-[#991B1B]"
                    >
                      {busyAction === 'wipe' ? 'Deleting...' : 'Confirm Permanent Delete'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmWipe(false)}
                      className="px-3 py-1.5 text-xs font-medium text-[#37433D] bg-white border border-[#D7DDD8] rounded-md"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const ToggleRow: React.FC<{
  title: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}> = ({ title, description, checked, disabled, onChange }) => (
  <div className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4">
    <div>
      <p className={`text-sm font-medium ${disabled ? 'text-[#8C9891]' : 'text-[#141C18]'}`}>
        {title}
      </p>
      <p className="mt-0.5 text-xs text-[#526058]">{description}</p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none disabled:opacity-40 ${
        checked ? 'bg-[#1F6E4A]' : 'bg-[#D2D8D3]'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  </div>
);
