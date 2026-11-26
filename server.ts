import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface HealthEntryPayload {
  date: string;
  steps?: number;
  sleepHours?: number;
  sleepQuality?: number;
  heartRateBpm?: number;
  activeMinutes?: number;
  waterLiters?: number;
  energyLevel?: number;
  notes?: string;
  source?: string;
}

interface HabitPayload {
  title: string;
  category: string;
  targetDaysPerWeek: number;
  completedDates: string[];
}

interface PrivacyPermissionsPayload {
  aiAnalysisEnabled: boolean;
  shareSleepWithAi: boolean;
  shareActivityWithAi: boolean;
  shareHabitsWithAi: boolean;
  shareVitalsWithAi: boolean;
  dailyStepGoal: number;
  dailySleepGoalHours: number;
}

function sanitizeEntriesForPrivacy(
  entries: HealthEntryPayload[],
  permissions: PrivacyPermissionsPayload
) {
  return entries.slice(0, 60).map((e) => {
    const clean: Record<string, string | number> = {
      date: String(e.date || '').slice(0, 10),
    };
    if (permissions.shareActivityWithAi) {
      if (typeof e.steps === 'number') clean.steps = e.steps;
      if (typeof e.activeMinutes === 'number') clean.activeMinutes = e.activeMinutes;
    }
    if (permissions.shareSleepWithAi) {
      if (typeof e.sleepHours === 'number') clean.sleepHours = e.sleepHours;
      if (typeof e.sleepQuality === 'number') clean.sleepQuality_1_to_5 = e.sleepQuality;
    }
    if (permissions.shareVitalsWithAi) {
      if (typeof e.heartRateBpm === 'number') clean.restingHeartRateBpm = e.heartRateBpm;
      if (typeof e.waterLiters === 'number') clean.waterLiters = e.waterLiters;
      if (typeof e.energyLevel === 'number') clean.energyLevel_1_to_5 = e.energyLevel;
    }
    if (typeof e.notes === 'string' && e.notes.trim()) {
      clean.userNote = e.notes.trim().slice(0, 200);
    }
    return clean;
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'lifekey-ai' });
  });

  app.post('/api/ai/analyze', async (req, res) => {
    try {
      const { entries, habits, permissions, userDisplayName } = req.body as {
        entries?: HealthEntryPayload[];
        habits?: HabitPayload[];
        permissions?: PrivacyPermissionsPayload;
        userDisplayName?: string;
      };

      if (!permissions || !permissions.aiAnalysisEnabled) {
        res.status(403).json({
          error: 'AI analysis is currently disabled in your Privacy & Data Ownership settings.',
        });
        return;
      }

      const dataSourcesUsed: string[] = [];
      if (permissions.shareSleepWithAi) dataSourcesUsed.push('Sleep');
      if (permissions.shareActivityWithAi) dataSourcesUsed.push('Activity & Steps');
      if (permissions.shareVitalsWithAi) dataSourcesUsed.push('Heart Rate, Hydration & Energy');
      if (permissions.shareHabitsWithAi) dataSourcesUsed.push('Habits & Routines');

      if (dataSourcesUsed.length === 0) {
        res.status(400).json({
          error: 'All data categories are toggled off for AI access. Enable at least one category in Privacy & Data Ownership.',
        });
        return;
      }

      const safeEntries = Array.isArray(entries) ? entries : [];
      const safeHabits = permissions.shareHabitsWithAi && Array.isArray(habits) ? habits.slice(0, 20) : [];

      if (safeEntries.length === 0 && safeHabits.length === 0) {
        res.status(400).json({
          error: 'No personal health entries or habits found yet. Log at least one entry or load the labelled sample dataset first.',
        });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const filteredEntries = sanitizeEntriesForPrivacy(safeEntries, permissions);
      const filteredHabits = safeHabits.map((h) => ({
        title: String(h.title || '').slice(0, 80),
        category: String(h.category || '').slice(0, 30),
        targetDaysPerWeek: Number(h.targetDaysPerWeek || 0),
        recentCompletionsCount: Array.isArray(h.completedDates) ? h.completedDates.length : 0,
        recentCompletedDates: Array.isArray(h.completedDates) ? h.completedDates.slice(-14) : [],
      }));

      const sortedDates = safeEntries.map((e) => e.date).filter(Boolean).sort();
      const windowLabel =
        sortedDates.length >= 2
          ? `${sortedDates[0]} to ${sortedDates[sortedDates.length - 1]} (${sortedDates.length} days)`
          : sortedDates.length === 1
            ? `${sortedDates[0]} (1 day)`
            : 'Habit records';

      const promptPayload = {
        userFirstName: typeof userDisplayName === 'string' ? userDisplayName.split(' ')[0] : 'there',
        goals: {
          dailyStepGoal: permissions.dailyStepGoal,
          dailySleepGoalHours: permissions.dailySleepGoalHours,
        },
        permittedCategories: dataSourcesUsed,
        dailyEntriesChronological: filteredEntries,
        habits: filteredHabits,
      };

      const systemInstruction = [
        'You are the personal intelligence engine for LIFEKEY AI ("Know Thyself — Your Data. Your Intelligence.").',
        'Analyze ONLY the provided user data. Never invent numbers, dates, correlations, or medical conditions that are not directly supported by the provided JSON.',
        'If a category (like Sleep, Activity, Vitals, or Habits) is omitted from permittedCategories, do NOT mention or guess values for it.',
        'Use warm, clear, everyday human language — avoid complicated medical jargon or diagnostic claims.',
        'Compare earlier days vs recent days when multiple days exist to spot real shifts in sleep duration, daily activity, resting heart rate, hydration, energy, and habit consistency.',
        'Every smart nudge must reference the specific observable pattern in the user data (for example, exact averages or day-to-day shifts) and give one practical, realistic everyday action.',
        'Keep the summary concise (2-4 sentences). Provide 3-5 patterns and 3-4 smart nudges.',
      ].join(' ');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analyze this personal health and lifestyle dataset and generate grounded patterns and smart nudges:\n${JSON.stringify(promptPayload)}`,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: 'A clear 2-4 sentence plain-language overview of what the data shows overall.',
              },
              patterns: {
                type: Type.ARRAY,
                description: '3 to 5 meaningful patterns observed directly in the data.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    area: {
                      type: Type.STRING,
                      description: 'Short category label such as Sleep, Activity, Fitness, Habits, or Routine.',
                    },
                    title: {
                      type: Type.STRING,
                      description: 'Concise pattern headline in plain English.',
                    },
                    explanation: {
                      type: Type.STRING,
                      description: 'Simple 2-sentence explanation citing the user numbers or trend without jargon.',
                    },
                    trend: {
                      type: Type.STRING,
                      description: 'One of: improving, steady, attention',
                    },
                  },
                  required: ['area', 'title', 'explanation', 'trend'],
                },
              },
              nudges: {
                type: Type.ARRAY,
                description: '3 to 4 personalized, actionable nudges strictly grounded in the user data.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING, description: 'Short action-oriented nudge title.' },
                    recommendation: { type: Type.STRING, description: 'Concrete everyday suggestion in plain language.' },
                    reason: { type: Type.STRING, description: 'The exact observation in the data that triggered this nudge.' },
                    priority: { type: Type.STRING, description: 'One of: high, medium, low' },
                    metricTag: { type: Type.STRING, description: 'Related metric like Sleep, Steps, Habits, or Hydration.' },
                  },
                  required: ['id', 'title', 'recommendation', 'reason', 'priority', 'metricTag'],
                },
              },
            },
            required: ['summary', 'patterns', 'nudges'],
          },
        },
      });

      const rawText = (response.text || '{}').trim();
      const parsed = JSON.parse(rawText);

      res.json({
        summary: String(parsed.summary || '').slice(0, 1200),
        dataWindowLabel: windowLabel.slice(0, 80),
        patterns: Array.isArray(parsed.patterns) ? parsed.patterns.slice(0, 8) : [],
        nudges: Array.isArray(parsed.nudges) ? parsed.nudges.slice(0, 6) : [],
        dataSourcesUsed,
      });
    } catch (error) {
      console.error('Gemini analyze error:', error);
      const message = error instanceof Error ? error.message : 'Failed to run AI intelligence analysis.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/ask', async (req, res) => {
    try {
      const { question, entries, habits, permissions } = req.body as {
        question?: string;
        entries?: HealthEntryPayload[];
        habits?: HabitPayload[];
        permissions?: PrivacyPermissionsPayload;
      };

      if (!question || typeof question !== 'string' || !question.trim()) {
        res.status(400).json({ error: 'Please enter a question about your data.' });
        return;
      }

      if (!permissions || !permissions.aiAnalysisEnabled) {
        res.status(403).json({
          error: 'AI analysis is paused in your Privacy & Data Ownership settings.',
        });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const safeEntries = Array.isArray(entries) ? entries : [];
      const filteredEntries = sanitizeEntriesForPrivacy(safeEntries, permissions);
      const filteredHabits =
        permissions.shareHabitsWithAi && Array.isArray(habits)
          ? habits.slice(0, 20).map((h) => ({
              title: String(h.title || '').slice(0, 80),
              category: h.category,
              targetDaysPerWeek: h.targetDaysPerWeek,
              completedCount: Array.isArray(h.completedDates) ? h.completedDates.length : 0,
            }))
          : [];

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `User question: "${question.trim().slice(0, 400)}"\n\nAvailable permitted data:\n${JSON.stringify({
          goals: {
            dailyStepGoal: permissions.dailyStepGoal,
            dailySleepGoalHours: permissions.dailySleepGoalHours,
          },
          entries: filteredEntries,
          habits: filteredHabits,
        })}`,
        config: {
          systemInstruction:
            'You are LIFEKEY AI. Answer the user question using ONLY their permitted data provided here. Explain clearly in plain everyday language, cite their real figures when answering, never invent missing metrics, and never offer medical diagnoses. If a metric category was turned off by privacy settings or has no entries, explicitly tell them so. Keep answers concise (under 140 words).',
        },
      });

      res.json({ answer: response.text || 'No response generated.' });
    } catch (error) {
      console.error('Gemini ask error:', error);
      const message = error instanceof Error ? error.message : 'Failed to answer question.';
      res.status(500).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LIFEKEY AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
