import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  Activity,
  BrainCircuit,
  CheckSquare,
  LogOut,
  Plus,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { auth } from './lib/firebase';
import {
  clearSampleDataset,
  createHabit,
  deleteAllPersonalData,
  deleteHabit,
  deleteHealthEntry,
  ensureUserProfile,
  loadSampleDataset,
  subscribeAiInsights,
  subscribeEmergencyProfile,
  subscribeHabits,
  subscribeHealthEntries,
  subscribeUserProfile,
  toggleHabitCompletion,
  upsertHealthEntry,
} from './lib/dataService';
import { AuthGate } from './components/AuthGate';
import { EmergencyPublicView } from './components/EmergencyPublicView';
import { EmergencySection } from './components/EmergencySection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HabitsSection } from './components/HabitsSection';
import { IntelligenceSection } from './components/IntelligenceSection';
import { LogEntryModal } from './components/LogEntryModal';
import { OverviewSection } from './components/OverviewSection';
import { PrivacySection } from './components/PrivacySection';
import type {
  AiInsightSnapshot,
  EmergencyProfile,
  Habit,
  HabitCategory,
  HealthEntry,
  NavSection,
  UserProfile,
} from './types';

const NAV_ITEMS: { id: NavSection; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'intelligence', label: 'AI Intelligence', icon: BrainCircuit },
  { id: 'habits', label: 'Habits & Goals', icon: CheckSquare },
  { id: 'emergency', label: 'Emergency ID', icon: QrCode },
  { id: 'privacy', label: 'Privacy & Data', icon: ShieldCheck },
];

const SECTION_TITLES: Record<NavSection, { title: string; subtitle: string }> = {
  overview: {
    title: 'Personal Intelligence Dashboard',
    subtitle: 'Your Data. Your Health. Your Intelligence.',
  },
  intelligence: {
    title: 'AI Health & Lifestyle Intelligence',
    subtitle: 'Plain-language patterns and grounded recommendations powered by Gemini',
  },
  habits: {
    title: 'Habit & Wellness Tracker',
    subtitle: 'Daily routines, weekly targets, and consistency tracking',
  },
  emergency: {
    title: 'Emergency Medical Identity',
    subtitle: 'Authorized medical context and revocable QR pass',
  },
  privacy: {
    title: 'Privacy & Data Ownership',
    subtitle: 'Granular AI permissions, personal targets, export, and deletion',
  },
};

function AppWorkspace() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);

  const [section, setSection] = useState<NavSection>('overview');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [entries, setEntries] = useState<HealthEntry[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [insights, setInsights] = useState<AiInsightSnapshot[]>([]);
  const [emergencyProfile, setEmergencyProfile] = useState<EmergencyProfile | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<HealthEntry | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!user) {
      setProfile(null);
      setEntries([]);
      setHabits([]);
      setInsights([]);
      setEmergencyProfile(null);
      setDataLoading(false);
      return;
    }

    let cancelled = false;
    const unsubs: (() => void)[] = [];
    setDataLoading(true);

    ensureUserProfile(user)
      .then(() => {
        if (cancelled) return;
        unsubs.push(subscribeUserProfile(user.uid, (p) => setProfile(p)));
        unsubs.push(
          subscribeHealthEntries(user.uid, (rows) => {
            setEntries(rows);
            setDataLoading(false);
          })
        );
        unsubs.push(subscribeHabits(user.uid, (rows) => setHabits(rows)));
        unsubs.push(subscribeAiInsights(user.uid, (rows) => setInsights(rows)));
        unsubs.push(subscribeEmergencyProfile(user.uid, (ep) => setEmergencyProfile(ep)));
      })
      .catch((err) => {
        console.error('Failed to initialize workspace:', err);
        setDataLoading(false);
      });

    return () => {
      cancelled = true;
      unsubs.forEach((u) => u());
    };
  }, [user]);

  // Support public Emergency QR route without requiring sign-in
  const emergencyToken = new URLSearchParams(window.location.search).get('emergency');
  if (emergencyToken) {
    return <EmergencyPublicView token={emergencyToken} />;
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F7F8F7] flex items-center justify-center text-sm text-[#526058]">
        Loading LIFEKEY AI...
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  const handleOpenLogModal = (entry?: HealthEntry) => {
    setEditingEntry(entry ?? null);
    setModalOpen(true);
  };

  const handleSaveEntry = async (
    payload: Omit<HealthEntry, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => {
    await upsertHealthEntry(user.uid, payload);
  };

  const handleDeleteEntry = async (entryId: string) => {
    await deleteHealthEntry(user.uid, entryId);
  };

  const handleCreateHabit = async (input: {
    title: string;
    category: HabitCategory;
    targetDaysPerWeek: number;
  }) => {
    await createHabit(user.uid, input);
  };

  const handleToggleHabitDate = async (habit: Habit, dateStr: string) => {
    await toggleHabitCompletion(user.uid, habit, dateStr);
  };

  const handleDeleteHabit = async (habitId: string) => {
    await deleteHabit(user.uid, habitId);
  };

  const headerInfo = SECTION_TITLES[section];

  return (
    <div className="min-h-screen bg-[#F7F8F7] text-[#141C18] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[248px] lg:shrink-0 bg-white border-r border-[#E4E7E4] min-h-screen sticky top-0 h-screen justify-between">
        <div>
          <div className="px-6 py-5 border-b border-[#EEF1EE]">
            <span className="text-base font-bold tracking-tight text-[#141C18] whitespace-nowrap">
              LIFEKEY AI
            </span>
          </div>

          <nav className="p-3 space-y-1" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#EAF4EE] text-[#1F6E4A]'
                      : 'text-[#526058] hover:text-[#141C18] hover:bg-[#F4F6F4]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-[#EEF1EE] space-y-3">
          <div className="px-2">
            <p className="text-xs font-medium text-[#141C18] truncate">
              {profile?.displayName || user.displayName || 'Member'}
            </p>
            <p className="text-[11px] text-[#64736B] truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#526058] hover:text-[#141C18] hover:bg-[#F4F6F4] rounded-lg transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col pb-20 lg:pb-0">
        {/* Top Bar */}
        <header className="bg-white border-b border-[#E4E7E4] px-4 sm:px-8 py-4 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-[#526058] lg:hidden">
              <span className="font-bold text-[#141C18]">LIFEKEY AI</span>
              <span aria-hidden="true">/</span>
              <span className="truncate">{headerInfo.title}</span>
            </div>
            <h1 className="hidden lg:block text-lg font-semibold text-[#141C18] truncate">
              {headerInfo.title}
            </h1>
            <p className="hidden sm:block text-xs text-[#526058] truncate">
              {headerInfo.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenLogModal()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#1F6E4A] rounded-lg hover:bg-[#195A3C] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Log Today&apos;s Data
            </button>
          </div>
        </header>

        {/* Viewport Container */}
        <main className="flex-1 w-full max-w-[1180px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {section === 'overview' && (
            <OverviewSection
              entries={entries}
              habits={habits}
              insights={insights}
              profile={profile}
              loading={dataLoading}
              onOpenLogModal={handleOpenLogModal}
              onDeleteEntry={handleDeleteEntry}
              onLoadSampleData={() => loadSampleDataset(user.uid)}
              onClearSampleData={() => clearSampleDataset(user.uid)}
              onNavigate={setSection}
            />
          )}

          {section === 'intelligence' && (
            <IntelligenceSection
              uid={user.uid}
              entries={entries}
              habits={habits}
              insights={insights}
              profile={profile}
              onNavigate={setSection}
              onOpenLogModal={() => handleOpenLogModal()}
            />
          )}

          {section === 'habits' && (
            <HabitsSection
              habits={habits}
              onCreateHabit={handleCreateHabit}
              onToggleDate={handleToggleHabitDate}
              onDeleteHabit={handleDeleteHabit}
            />
          )}

          {section === 'emergency' && (
            <EmergencySection
              uid={user.uid}
              userDisplayName={profile?.displayName || user.displayName || 'LIFEKEY Member'}
              emergencyProfile={emergencyProfile}
            />
          )}

          {section === 'privacy' && (
            <PrivacySection
              uid={user.uid}
              profile={profile}
              entries={entries}
              habits={habits}
              emergencyProfile={emergencyProfile}
              onLoadSampleData={() => loadSampleDataset(user.uid)}
              onClearSampleData={() => clearSampleDataset(user.uid)}
              onDeleteAllPersonalData={() =>
                deleteAllPersonalData(user.uid, emergencyProfile?.shareToken)
              }
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation (compact <= 15% height) */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E4E7E4] grid grid-cols-5"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`py-2.5 px-1 flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                active ? 'text-[#1F6E4A]' : 'text-[#526058]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-full">{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>

      <LogEntryModal
        isOpen={modalOpen}
        initialEntry={editingEntry}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveEntry}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppWorkspace />
    </ErrorBoundary>
  );
}
