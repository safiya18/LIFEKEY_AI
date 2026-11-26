import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { HealthEntry } from '../types';

function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export const LogEntryModal: React.FC<{
  isOpen: boolean;
  initialEntry?: HealthEntry | null;
  onClose: () => void;
  onSave: (payload: Omit<HealthEntry, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
}> = ({ isOpen, initialEntry, onClose, onSave }) => {
  const [date, setDate] = useState(getTodayIso());
  const [steps, setSteps] = useState('7500');
  const [sleepHours, setSleepHours] = useState('7.4');
  const [sleepQuality, setSleepQuality] = useState('4');
  const [heartRateBpm, setHeartRateBpm] = useState('64');
  const [activeMinutes, setActiveMinutes] = useState('35');
  const [waterLiters, setWaterLiters] = useState('2.1');
  const [energyLevel, setEnergyLevel] = useState('4');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (initialEntry) {
      setDate(initialEntry.date);
      setSteps(String(initialEntry.steps));
      setSleepHours(String(initialEntry.sleepHours));
      setSleepQuality(String(initialEntry.sleepQuality));
      setHeartRateBpm(String(initialEntry.heartRateBpm));
      setActiveMinutes(String(initialEntry.activeMinutes));
      setWaterLiters(String(initialEntry.waterLiters));
      setEnergyLevel(String(initialEntry.energyLevel));
      setNotes(initialEntry.notes || '');
    } else {
      setDate(getTodayIso());
      setSteps('7800');
      setSleepHours('7.5');
      setSleepQuality('4');
      setHeartRateBpm('64');
      setActiveMinutes('35');
      setWaterLiters('2.2');
      setEnergyLevel('4');
      setNotes('');
    }
    setError(null);
  }, [isOpen, initialEntry]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError('Please pick a valid date.');
      return;
    }

    const parsedSteps = Number(steps);
    const parsedSleep = Number(sleepHours);
    const parsedHr = Number(heartRateBpm);
    const parsedActive = Number(activeMinutes);
    const parsedWater = Number(waterLiters);

    if (Number.isNaN(parsedSteps) || parsedSteps < 0 || parsedSteps > 150000) {
      setError('Steps must be between 0 and 150,000.');
      return;
    }
    if (Number.isNaN(parsedSleep) || parsedSleep < 0 || parsedSleep > 24) {
      setError('Sleep duration must be between 0 and 24 hours.');
      return;
    }
    if (Number.isNaN(parsedHr) || parsedHr < 30 || parsedHr > 220) {
      setError('Resting heart rate must be between 30 and 220 bpm.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        date,
        steps: parsedSteps,
        sleepHours: parsedSleep,
        sleepQuality: Number(sleepQuality),
        heartRateBpm: parsedHr,
        activeMinutes: Number.isNaN(parsedActive) ? 0 : parsedActive,
        waterLiters: Number.isNaN(parsedWater) ? 0 : parsedWater,
        energyLevel: Number(energyLevel),
        notes: notes.trim().slice(0, 500),
        source: 'manual',
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save entry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#141C18]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-entry-title"
    >
      <div className="bg-white border border-[#E4E7E4] rounded-xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#EEF1EE]">
          <div>
            <h2 id="log-entry-title" className="text-lg font-semibold text-[#141C18]">
              {initialEntry ? `Edit Log · ${initialEntry.date}` : 'Log Daily Health & Lifestyle'}
            </h2>
            <p className="mt-0.5 text-xs text-[#526058]">
              Manual check-ins are stored privately in your account as verified personal data.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-[#526058] hover:text-[#141C18] rounded-lg hover:bg-[#F2F4F2] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="p-3 text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#37433D] mb-1.5">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                disabled={Boolean(initialEntry)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-[#D7DDD8] rounded-lg focus:outline-none focus:border-[#1F6E4A] disabled:bg-[#F4F6F4]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#37433D] mb-1.5">Daily Steps</label>
              <input
                type="number"
                min={0}
                max={150000}
                value={steps}
                onChange={(e) => setSteps(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-[#D7DDD8] rounded-lg focus:outline-none focus:border-[#1F6E4A]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#37433D] mb-1.5">
                Sleep Duration (hours)
              </label>
              <input
                type="number"
                step="0.1"
                min={0}
                max={24}
                value={sleepHours}
                onChange={(e) => setSleepHours(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-[#D7DDD8] rounded-lg focus:outline-none focus:border-[#1F6E4A]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#37433D] mb-1.5">
                Resting Heart Rate (bpm)
              </label>
              <input
                type="number"
                min={30}
                max={220}
                value={heartRateBpm}
                onChange={(e) => setHeartRateBpm(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-[#D7DDD8] rounded-lg focus:outline-none focus:border-[#1F6E4A]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#37433D] mb-1.5">
                Active Minutes
              </label>
              <input
                type="number"
                min={0}
                max={1440}
                value={activeMinutes}
                onChange={(e) => setActiveMinutes(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-[#D7DDD8] rounded-lg focus:outline-none focus:border-[#1F6E4A]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#37433D] mb-1.5">
                Hydration (liters)
              </label>
              <input
                type="number"
                step="0.1"
                min={0}
                max={15}
                value={waterLiters}
                onChange={(e) => setWaterLiters(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-[#D7DDD8] rounded-lg focus:outline-none focus:border-[#1F6E4A]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#37433D] mb-1.5">
                Sleep Quality (1–5)
              </label>
              <select
                value={sleepQuality}
                onChange={(e) => setSleepQuality(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D7DDD8] rounded-lg focus:outline-none focus:border-[#1F6E4A]"
              >
                <option value="1">1 — Very restless</option>
                <option value="2">2 — Light or interrupted</option>
                <option value="3">3 — Fair</option>
                <option value="4">4 — Restorative</option>
                <option value="5">5 — Deep and refreshed</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#37433D] mb-1.5">
                Energy Level (1–5)
              </label>
              <select
                value={energyLevel}
                onChange={(e) => setEnergyLevel(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D7DDD8] rounded-lg focus:outline-none focus:border-[#1F6E4A]"
              >
                <option value="1">1 — Exhausted</option>
                <option value="2">2 — Low energy</option>
                <option value="3">3 — Steady</option>
                <option value="4">4 — Good focus</option>
                <option value="5">5 — Peak vitality</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#37433D] mb-1.5">
              Daily Context Note (optional)
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Late dinner, evening walk, stressful morning..."
              className="w-full px-3 py-2 text-sm bg-white border border-[#D7DDD8] rounded-lg focus:outline-none focus:border-[#1F6E4A]"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#EEF1EE]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#526058] hover:text-[#141C18] rounded-lg hover:bg-[#F2F4F2] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1F6E4A] rounded-lg hover:bg-[#195A3C] disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {saving ? 'Saving...' : 'Save Check-In'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
