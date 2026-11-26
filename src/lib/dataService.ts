import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import { buildSampleDataset } from './sampleData';
import type {
  AiInsightSnapshot,
  BloodType,
  DataSource,
  EmergencyPass,
  EmergencyProfile,
  Habit,
  HabitCategory,
  HealthEntry,
  UserProfile,
} from '../types';

export function createRandomToken(length = 24): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const profile: UserProfile = {
      uid: user.uid,
      displayName: (user.displayName || user.email?.split('@')[0] || 'Member').slice(0, 80),
      email: (user.email || '').slice(0, 160),
      aiAnalysisEnabled: true,
      shareSleepWithAi: true,
      shareActivityWithAi: true,
      shareHabitsWithAi: true,
      shareVitalsWithAi: true,
      dailyStepGoal: 8000,
      dailySleepGoalHours: 7.5,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profile);
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void
): Unsubscribe {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      onData(snap.exists() ? (snap.data() as UserProfile) : null);
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      | 'displayName'
      | 'aiAnalysisEnabled'
      | 'shareSleepWithAi'
      | 'shareActivityWithAi'
      | 'shareHabitsWithAi'
      | 'shareVitalsWithAi'
      | 'dailyStepGoal'
      | 'dailySleepGoalHours'
    >
  >
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeHealthEntries(
  uid: string,
  onData: (entries: HealthEntry[]) => void
): Unsubscribe {
  const path = `users/${uid}/healthEntries`;
  const q = query(collection(db, 'users', uid, 'healthEntries'), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<HealthEntry, 'id'>),
      }));
      rows.sort((a, b) => a.date.localeCompare(b.date));
      onData(rows);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function upsertHealthEntry(
  uid: string,
  entry: Omit<HealthEntry, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const entryId = entry.date;
  const path = `users/${uid}/healthEntries/${entryId}`;
  const ref = doc(db, 'users', uid, 'healthEntries', entryId);

  const sanitized = {
    date: entry.date,
    steps: Math.max(0, Math.min(150000, Math.round(Number(entry.steps) || 0))),
    sleepHours: Math.max(0, Math.min(24, Number(Number(entry.sleepHours).toFixed(1)) || 0)),
    sleepQuality: Math.max(1, Math.min(5, Math.round(Number(entry.sleepQuality) || 3))),
    heartRateBpm: Math.max(30, Math.min(220, Math.round(Number(entry.heartRateBpm) || 65))),
    activeMinutes: Math.max(0, Math.min(1440, Math.round(Number(entry.activeMinutes) || 0))),
    waterLiters: Math.max(0, Math.min(15, Number(Number(entry.waterLiters).toFixed(1)) || 0)),
    energyLevel: Math.max(1, Math.min(5, Math.round(Number(entry.energyLevel) || 3))),
    notes: String(entry.notes || '').trim().slice(0, 500),
    source: (entry.source === 'sample' ? 'sample' : 'manual') as DataSource,
  };

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteHealthEntry(uid: string, entryId: string): Promise<void> {
  const path = `users/${uid}/healthEntries/${entryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'healthEntries', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeHabits(
  uid: string,
  onData: (habits: Habit[]) => void
): Unsubscribe {
  const path = `users/${uid}/habits`;
  const q = query(collection(db, 'users', uid, 'habits'), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Habit, 'id'>),
      }));
      onData(rows);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createHabit(
  uid: string,
  input: {
    title: string;
    category: HabitCategory;
    targetDaysPerWeek: number;
  }
): Promise<void> {
  const habitId = `habit_${Date.now()}_${createRandomToken(6)}`;
  const path = `users/${uid}/habits/${habitId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'habits', habitId), {
      ownerId: uid,
      title: input.title.trim().slice(0, 80),
      category: input.category,
      targetDaysPerWeek: Math.max(1, Math.min(7, Math.round(input.targetDaysPerWeek))),
      completedDates: [],
      isActive: true,
      source: 'manual',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleHabitCompletion(
  uid: string,
  habit: Habit,
  dateStr: string
): Promise<void> {
  const path = `users/${uid}/habits/${habit.id}`;
  const hasDate = habit.completedDates.includes(dateStr);
  const nextDates = hasDate
    ? habit.completedDates.filter((d) => d !== dateStr)
    : [...habit.completedDates, dateStr].sort().slice(-366);

  try {
    await updateDoc(doc(db, 'users', uid, 'habits', habit.id), {
      completedDates: nextDates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteHabit(uid: string, habitId: string): Promise<void> {
  const path = `users/${uid}/habits/${habitId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'habits', habitId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeAiInsights(
  uid: string,
  onData: (insights: AiInsightSnapshot[]) => void
): Unsubscribe {
  const path = `users/${uid}/aiInsights`;
  const q = query(collection(db, 'users', uid, 'aiInsights'), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AiInsightSnapshot, 'id'>),
      }));
      rows.sort((a, b) => b.id.localeCompare(a.id));
      onData(rows);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function saveAiInsight(
  uid: string,
  insight: Omit<AiInsightSnapshot, 'id' | 'ownerId' | 'createdAt'>
): Promise<void> {
  const insightId = `insight_${Date.now()}_${createRandomToken(4)}`;
  const path = `users/${uid}/aiInsights/${insightId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'aiInsights', insightId), {
      ownerId: uid,
      summary: String(insight.summary || '').slice(0, 1200),
      dataWindowLabel: String(insight.dataWindowLabel || '').slice(0, 80),
      patterns: insight.patterns.slice(0, 8),
      nudges: insight.nudges.slice(0, 6),
      dataSourcesUsed: insight.dataSourcesUsed.slice(0, 6),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeEmergencyProfile(
  uid: string,
  onData: (profile: EmergencyProfile | null) => void
): Unsubscribe {
  const path = `users/${uid}/emergencyProfile/identity`;
  return onSnapshot(
    doc(db, 'users', uid, 'emergencyProfile', 'identity'),
    (snap) => {
      onData(snap.exists() ? (snap.data() as EmergencyProfile) : null);
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export async function saveEmergencyProfileAndSyncPass(
  uid: string,
  profile: Omit<EmergencyProfile, 'ownerId' | 'updatedAt'>
): Promise<EmergencyProfile> {
  const profilePath = `users/${uid}/emergencyProfile/identity`;
  const profileRef = doc(db, 'users', uid, 'emergencyProfile', 'identity');
  const shareToken = profile.shareToken || createRandomToken(24);

  const normalized: Omit<EmergencyProfile, 'ownerId' | 'updatedAt'> = {
    fullName: (profile.fullName || 'LIFEKEY Member').trim().slice(0, 100),
    bloodType: (profile.bloodType || 'Unknown') as BloodType,
    allergies: profile.allergies.map((s) => s.trim()).filter(Boolean).slice(0, 25),
    conditions: profile.conditions.map((s) => s.trim()).filter(Boolean).slice(0, 25),
    medications: profile.medications.map((s) => s.trim()).filter(Boolean).slice(0, 25),
    emergencyContactName: profile.emergencyContactName.trim().slice(0, 100),
    emergencyContactPhone: profile.emergencyContactPhone.trim().slice(0, 40),
    emergencyContactRelation: profile.emergencyContactRelation.trim().slice(0, 50),
    shareToken,
    qrEnabled: Boolean(profile.qrEnabled),
    allowAllergies: Boolean(profile.allowAllergies),
    allowConditions: Boolean(profile.allowConditions),
    allowMedications: Boolean(profile.allowMedications),
    allowBloodType: Boolean(profile.allowBloodType),
    allowContact: Boolean(profile.allowContact),
  };

  try {
    const existingProfile = await getDoc(profileRef);
    if (existingProfile.exists()) {
      await updateDoc(profileRef, {
        ...normalized,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(profileRef, {
        ownerId: uid,
        ...normalized,
        updatedAt: serverTimestamp(),
      });
    }

    const passRef = doc(db, 'emergencyPasses', shareToken);
    if (normalized.qrEnabled) {
      const passPayload: EmergencyPass = {
        ownerId: uid,
        isActive: true,
        fullName: normalized.fullName,
        bloodType: normalized.allowBloodType ? normalized.bloodType : 'Withheld',
        allergies: normalized.allowAllergies ? normalized.allergies : [],
        conditions: normalized.allowConditions ? normalized.conditions : [],
        medications: normalized.allowMedications ? normalized.medications : [],
        emergencyContactName: normalized.allowContact ? normalized.emergencyContactName : '',
        emergencyContactPhone: normalized.allowContact ? normalized.emergencyContactPhone : '',
        emergencyContactRelation: normalized.allowContact ? normalized.emergencyContactRelation : '',
        updatedAt: serverTimestamp(),
      };
      const existingPass = await getDoc(passRef);
      if (existingPass.exists()) {
        await updateDoc(passRef, {
          isActive: passPayload.isActive,
          fullName: passPayload.fullName,
          bloodType: passPayload.bloodType,
          allergies: passPayload.allergies,
          conditions: passPayload.conditions,
          medications: passPayload.medications,
          emergencyContactName: passPayload.emergencyContactName,
          emergencyContactPhone: passPayload.emergencyContactPhone,
          emergencyContactRelation: passPayload.emergencyContactRelation,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(passRef, passPayload);
      }
    } else {
      const existingPass = await getDoc(passRef);
      if (existingPass.exists()) {
        await deleteDoc(passRef);
      }
    }

    return {
      ownerId: uid,
      ...normalized,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }
}

export async function revokeEmergencyQr(
  uid: string,
  currentProfile: EmergencyProfile,
  regenerateToken = false
): Promise<void> {
  const oldToken = currentProfile.shareToken;
  const profileRef = doc(db, 'users', uid, 'emergencyProfile', 'identity');
  try {
    if (oldToken) {
      await deleteDoc(doc(db, 'emergencyPasses', oldToken)).catch(() => {});
    }
    const nextToken = regenerateToken ? createRandomToken(24) : oldToken;
    await updateDoc(profileRef, {
      qrEnabled: false,
      shareToken: nextToken,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/emergencyProfile/identity`);
  }
}

export async function fetchEmergencyPassByToken(token: string): Promise<EmergencyPass | null> {
  if (!/^[a-zA-Z0-9_-]{8,128}$/.test(token)) {
    return null;
  }
  try {
    const snap = await getDoc(doc(db, 'emergencyPasses', token));
    if (!snap.exists()) return null;
    const data = snap.data() as EmergencyPass;
    return data.isActive ? data : null;
  } catch {
    return null;
  }
}

export async function loadSampleDataset(uid: string): Promise<void> {
  const { entries, habits } = buildSampleDataset();
  const batch = writeBatch(db);

  try {
    const existingEntriesSnap = await getDocs(
      query(collection(db, 'users', uid, 'healthEntries'), where('ownerId', '==', uid))
    );
    const manualDates = new Set(
      existingEntriesSnap.docs
        .filter((d) => (d.data() as HealthEntry).source === 'manual')
        .map((d) => d.id)
    );

    for (const row of entries) {
      if (manualDates.has(row.date)) continue;
      const ref = doc(db, 'users', uid, 'healthEntries', row.date);
      batch.set(ref, {
        ownerId: uid,
        ...row,
        source: 'sample',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const h of habits) {
      const ref = doc(db, 'users', uid, 'habits', h.id);
      batch.set(ref, {
        ownerId: uid,
        title: h.title,
        category: h.category,
        targetDaysPerWeek: h.targetDaysPerWeek,
        completedDates: h.completedDates,
        isActive: true,
        source: 'sample',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function clearSampleDataset(uid: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    const entriesSnap = await getDocs(
      query(collection(db, 'users', uid, 'healthEntries'), where('ownerId', '==', uid))
    );
    for (const d of entriesSnap.docs) {
      if ((d.data() as HealthEntry).source === 'sample') {
        batch.delete(d.ref);
      }
    }

    const habitsSnap = await getDocs(
      query(collection(db, 'users', uid, 'habits'), where('ownerId', '==', uid))
    );
    for (const d of habitsSnap.docs) {
      if ((d.data() as Habit).source === 'sample') {
        batch.delete(d.ref);
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}

export async function deleteAllPersonalData(
  uid: string,
  emergencyShareToken?: string
): Promise<void> {
  try {
    const batch = writeBatch(db);

    const entriesSnap = await getDocs(
      query(collection(db, 'users', uid, 'healthEntries'), where('ownerId', '==', uid))
    );
    entriesSnap.docs.forEach((d) => batch.delete(d.ref));

    const habitsSnap = await getDocs(
      query(collection(db, 'users', uid, 'habits'), where('ownerId', '==', uid))
    );
    habitsSnap.docs.forEach((d) => batch.delete(d.ref));

    const insightsSnap = await getDocs(
      query(collection(db, 'users', uid, 'aiInsights'), where('ownerId', '==', uid))
    );
    insightsSnap.docs.forEach((d) => batch.delete(d.ref));

    const emergencyRef = doc(db, 'users', uid, 'emergencyProfile', 'identity');
    const emergencySnap = await getDoc(emergencyRef);
    if (emergencySnap.exists()) {
      batch.delete(emergencyRef);
    }

    if (emergencyShareToken) {
      const passRef = doc(db, 'emergencyPasses', emergencyShareToken);
      const passSnap = await getDoc(passRef);
      if (passSnap.exists()) {
        batch.delete(passRef);
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}
