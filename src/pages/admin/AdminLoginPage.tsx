import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';

export const AdminLoginPage: React.FC = () => {
  const { navigate, settings, user, isAdmin, signInWithGoogle, signOut } = useApp();
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    if (user && isAdmin) {
      navigate('/admin');
    }
  }, [user, isAdmin, navigate]);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    try {
      const ok = await signInWithGoogle();
      if (ok) navigate('/admin');
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface grid grid-cols-1 lg:grid-cols-12">
      {/* Left Brand & Architectural Panel */}
      <section
        aria-label="Platform overview"
        className="lg:col-span-5 bg-primary text-on-primary p-8 lg:p-12 flex flex-col justify-between gap-10"
      >
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-lg bg-primary-container text-on-primary flex items-center justify-center border border-on-primary/15">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              apartment
            </span>
          </span>
          <div className="flex flex-col">
            <span className="font-headline text-lg font-bold leading-none">
              {settings.companyName}
            </span>
            <span className="text-xs text-on-primary-container mt-1">
              Agency CRM &amp; Brand Console
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <h1 className="font-headline text-3xl lg:text-4xl font-semibold text-on-primary leading-tight">
            Command Your Real Estate Practice.
          </h1>
          <p className="text-sm text-on-primary-container leading-relaxed max-w-md">
            Manage MahaRERA-verified inventory, route buyer enquiries in real time, and publish
            updates directly to your custom-branded website.
          </p>
          <div className="flex flex-col gap-3 pt-2 text-sm">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[18px] text-on-primary-container">
                verified_user
              </span>
              <span>Centralized MahaRERA &amp; Property Vault</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[18px] text-on-primary-container">
                view_kanban
              </span>
              <span>Kanban Leads Pipeline &amp; Site Visit Scheduler</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[18px] text-on-primary-container">
                palette
              </span>
              <span>Live White-Label Brand &amp; Theme Sync</span>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-on-primary/15 flex items-center justify-between text-xs text-on-primary-container">
          <span>Navi Mumbai · Mumbai · Thane</span>
          <span className="tabular-nums">MahaRERA: {settings.mahareraId}</span>
        </div>
      </section>

      {/* Right Auth Card Panel */}
      <main className="lg:col-span-7 flex flex-col justify-center items-center p-8 lg:p-12">
        <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-2xl p-8 flex flex-col gap-6">
          <div>
            <h2 className="font-headline text-2xl font-semibold text-on-surface">
              Sign in to Agency CRM
            </h2>
            <p className="text-xs text-on-surface-variant mt-1">
              Authorized advisors and principal brokers only
            </p>
          </div>

          {user && !isAdmin && (
            <div className="p-4 rounded-xl bg-warning-container/40 border border-accent/40 text-xs text-on-surface flex flex-col gap-2">
              <p className="font-semibold">Signed in as {user.email}</p>
              <p className="text-on-surface-variant">
                This Google account is not yet authorized in the agency admin allowlist. Switch to
                an authorized administrator account to access the CRM.
              </p>
              <button
                type="button"
                onClick={() => void signOut()}
                className="self-start text-primary font-semibold hover:underline"
              >
                Sign out and switch account
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleGoogleSignIn()}
            disabled={signingIn}
            className="w-full py-3.5 px-5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors flex items-center justify-center gap-3 disabled:opacity-60"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1H12v2.9h5.35c-.25 1.45-1.55 4.25-5.35 4.25a5.9 5.9 0 0 1 0-11.8c1.7 0 2.85.7 3.5 1.35l2.4-2.3A9.15 9.15 0 0 0 12 3a9 9 0 1 0 0 18c5.2 0 8.65-3.65 8.65-8.8 0-.6-.05-1.05-.15-1.1Z"
              />
            </svg>
            {signingIn ? 'Signing in...' : 'Continue with Google'}
          </button>

          <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/60 text-xs text-on-surface-variant leading-relaxed">
            <p className="font-semibold text-on-surface mb-1">Role-based Firebase Authentication</p>
            <p>
              Access to leads, enquiries, listings, and brand settings is secured by verified Google
              sign-in and Firestore security rules.
            </p>
          </div>

          <div className="pt-4 border-t border-outline-variant/60 flex items-center justify-between text-xs text-on-surface-variant">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 text-primary font-medium hover:underline"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              Public Website
            </button>
            <span>256-bit TLS Encrypted</span>
          </div>
        </div>
      </main>
    </div>
  );
};
