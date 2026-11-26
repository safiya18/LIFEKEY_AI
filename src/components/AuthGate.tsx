import React, { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { ArrowRight } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';

export const AuthGate: React.FC = () => {
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    setError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to complete sign-in. Please try again.'
      );
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8F7] text-[#141C18] flex flex-col">
      {/* Clean 3-zone header */}
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-8 border-b border-[#E4E7E4]">
        <span className="text-lg font-bold tracking-tight text-[#141C18] whitespace-nowrap shrink-0">
          LIFEKEY AI
        </span>
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#526058]">
          <a href="#vision" className="hover:text-[#141C18] transition-colors whitespace-nowrap">
            Vision
          </a>
          <a href="#modules" className="hover:text-[#141C18] transition-colors whitespace-nowrap">
            Capabilities
          </a>
          <a href="#ownership" className="hover:text-[#141C18] transition-colors whitespace-nowrap">
            Data Ownership
          </a>
        </nav>
        <button
          type="button"
          onClick={handleSignIn}
          disabled={signingIn}
          className="px-4 py-2 text-xs font-medium text-white bg-[#1F6E4A] rounded-lg hover:bg-[#195A3C] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
        >
          {signingIn ? 'Signing in...' : 'Sign In'}
        </button>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-12 lg:py-20 space-y-16">
        {/* Hero Split */}
        <section id="vision" className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-xs font-medium text-[#1F6E4A]">
              Know Thyself · Personal Intelligence Platform
            </p>
            <h1 className="mt-3 text-3xl sm:text-5xl font-semibold tracking-tight text-[#141C18] leading-[1.12] text-balance">
              Your Data. Your Health. Your Intelligence.
            </h1>
            <p className="mt-5 text-base text-[#526058] max-w-xl leading-relaxed">
              LIFEKEY AI brings together your daily movement, sleep, vitals, and habits in one private workspace—then uses Google Gemini to explain patterns in plain language and offer timely, grounded nudges.
            </p>

            {error && (
              <div className="mt-5 p-3 text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg max-w-md">
                {error}
              </div>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={handleSignIn}
                disabled={signingIn}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#1F6E4A] rounded-lg hover:bg-[#195A3C] disabled:opacity-50 transition-colors"
              >
                {signingIn ? 'Connecting Account...' : 'Continue with Google'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <span className="text-xs text-[#526058]">
                Private per-user storage · Export or delete anytime
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#E4E7E4] rounded-xl p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-[#526058]">How LIFEKEY AI Works</p>
              <div className="mt-5 divide-y divide-[#EEF1EE]">
                <StepItem
                  num="01"
                  title="Unify your daily signals"
                  desc="Log steps, sleep hours, heart rate, active minutes, hydration, and daily habits in one structured timeline."
                />
                <StepItem
                  num="02"
                  title="Analyze patterns with Gemini"
                  desc="Spot shifts in sleep duration, movement dips, and habit consistency—explained without medical jargon."
                />
                <StepItem
                  num="03"
                  title="Stay in control of your data"
                  desc="Choose which categories AI can read, manage revocable Emergency QR access, and export or wipe records anytime."
                />
              </div>
            </div>
          </div>
        </section>

        {/* Core Modules */}
        <section id="modules" className="pt-8 border-t border-[#E4E7E4]">
          <h2 className="text-xl font-semibold text-[#141C18]">Built Around Real Everyday Clarity</h2>
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            <FeatureColumn
              title="Personal Intelligence Dashboard"
              body="Interactive daily, weekly, and monthly trend views across steps, sleep, resting heart rate, and active minutes."
            />
            <FeatureColumn
              title="AI Pattern & Nudge Engine"
              body="Google Gemini examines your actual logged history to deliver plain-English insights and relevant next steps."
            />
            <FeatureColumn
              title="Habits & Emergency Identity"
              body="Track weekly habit consistency alongside an optional, revocable Emergency Medical QR pass."
            />
          </div>
        </section>

        <section
          id="ownership"
          className="bg-white border border-[#E4E7E4] rounded-xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6"
        >
          <div className="max-w-2xl">
            <h2 className="text-lg font-semibold text-[#141C18]">Privacy & Data Ownership First</h2>
            <p className="mt-1.5 text-sm text-[#526058] leading-relaxed">
              Your records belong exclusively to your account. No fake smartwatch integrations, no invented health scores, and no AI access without your explicit per-category permission.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignIn}
            disabled={signingIn}
            className="px-5 py-2.5 text-sm font-medium text-[#141C18] bg-[#F2F4F2] rounded-lg hover:bg-[#E7ECE8] transition-colors whitespace-nowrap shrink-0"
          >
            Open Your Workspace
          </button>
        </section>
      </main>
    </div>
  );
};

const StepItem: React.FC<{ num: string; title: string; desc: string }> = ({ num, title, desc }) => (
  <div className="py-4 first:pt-0 last:pb-0">
    <div className="flex items-baseline gap-2.5">
      <span className="text-xs font-mono font-medium text-[#1F6E4A]">{num}.</span>
      <h3 className="text-sm font-semibold text-[#141C18]">{title}</h3>
    </div>
    <p className="mt-1 pl-6 text-xs text-[#526058] leading-relaxed">{desc}</p>
  </div>
);

const FeatureColumn: React.FC<{ title: string; body: string }> = ({ title, body }) => (
  <div className="bg-white border border-[#E4E7E4] rounded-xl p-5">
    <h3 className="text-base font-semibold text-[#141C18]">{title}</h3>
    <p className="mt-2 text-sm text-[#526058] leading-relaxed">{body}</p>
  </div>
);
