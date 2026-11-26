export type NavSection = 'overview' | 'intelligence' | 'habits' | 'emergency' | 'privacy';

export type TimeRange = 'daily' | 'weekly' | 'monthly';

export type DataSource = 'manual' | 'sample';

export type HabitCategory = 'movement' | 'sleep' | 'nutrition' | 'mindfulness' | 'hydration';

export type BloodType = 'Unknown' | 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  aiAnalysisEnabled: boolean;
  shareSleepWithAi: boolean;
  shareActivityWithAi: boolean;
  shareHabitsWithAi: boolean;
  shareVitalsWithAi: boolean;
  dailyStepGoal: number;
  dailySleepGoalHours: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HealthEntry {
  id: string;
  ownerId: string;
  date: string; // YYYY-MM-DD
  steps: number;
  sleepHours: number;
  sleepQuality: number; // 1-5
  heartRateBpm: number;
  activeMinutes: number;
  waterLiters: number;
  energyLevel: number; // 1-5
  notes: string;
  source: DataSource;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Habit {
  id: string;
  ownerId: string;
  title: string;
  category: HabitCategory;
  targetDaysPerWeek: number;
  completedDates: string[];
  isActive: boolean;
  source: DataSource;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AiPattern {
  area: string;
  title: string;
  explanation: string;
  trend: 'improving' | 'steady' | 'attention' | string;
}

export interface SmartNudge {
  id: string;
  title: string;
  recommendation: string;
  reason: string;
  priority: 'high' | 'medium' | 'low' | string;
  metricTag: string;
}

export interface AiInsightSnapshot {
  id: string;
  ownerId: string;
  summary: string;
  dataWindowLabel: string;
  patterns: AiPattern[];
  nudges: SmartNudge[];
  dataSourcesUsed: string[];
  createdAt?: unknown;
}

export interface EmergencyProfile {
  ownerId: string;
  fullName: string;
  bloodType: BloodType;
  allergies: string[];
  conditions: string[];
  medications: string[];
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelation: string;
  shareToken: string;
  qrEnabled: boolean;
  allowAllergies: boolean;
  allowConditions: boolean;
  allowMedications: boolean;
  allowBloodType: boolean;
  allowContact: boolean;
  updatedAt?: unknown;
}

export interface EmergencyPass {
  ownerId: string;
  isActive: boolean;
  fullName: string;
  bloodType: string;
  allergies: string[];
  conditions: string[];
  medications: string[];
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelation: string;
  updatedAt?: unknown;
}
