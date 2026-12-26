import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { validateSafeAdminNextRoute } from '../../lib/pipelineCycle';
import {
  buildBrokerAccessEnquiryPayload,
  formatAccessRequestRef,
  validateBrokerAccessRequest,
} from '../../lib/accessRequest';
import {
  useStaggeredText,
  useMaskReveal,
  useSlowZoomMount,
} from '../../hooks/useAnimations';

type ConsoleMode = 'signin' | 'register';

function readInviteCodeFromRoute(route: string): string {
  const idx = route.indexOf('?');
  if (idx === -1) return '';
  const params = new URLSearchParams(route.slice(idx + 1));
  return (params.get('invite') || '').trim().toUpperCase();
}

function readNextRoute(route: string): string {
  const idx = route.indexOf('?');
  if (idx === -1) return '/admin';
  const params = new URLSearchParams(route.slice(idx + 1));
  return validateSafeAdminNextRoute(params.get('next'));
}

export const AdminLoginPage: React.FC = () => {
  const {
    route,
    navigate,
    settings,
    user,
    authReady,
    isAdmin,
    checkingAdmin,
    pendingInvite,
    lastInviteStatus,
    signInWithGoogle,
    recheckAdminAccess,
    signOut,
    acceptBrokerInvite,
    submitEnquiry,
    showToast,
  } = useApp();

  const urlInviteCode = useMemo(() => readInviteCodeFromRoute(route), [route]);
  const nextRoute = useMemo(() => readNextRoute(route), [route]);

  const [signingIn, setSigningIn] = useState(false);
  const [rechecking, setRechecking] = useState(false);
  const [activating, setActivating] = useState(false);
  const [mode, setMode] = useState<ConsoleMode>('signin');
  const [inviteCode, setInviteCode] = useState<string>(urlInviteCode);
  const [activationError, setActivationError] = useState<string | null>(null);

  // Request broker access form state
  const [fullName, setFullName] = useState('');
  const [agencyName, setAgencyName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regLocalities, setRegLocalities] = useState('Vashi, Seawoods');
  const [regRera, setRegRera] = useState('');
  const [regNotes, setRegNotes] = useState('');
  const [regError, setRegError] = useState<string | null>(null);
  const [submittingReg, setSubmittingReg] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState<{
    refCode: string;
    email: string;
    fullName: string;
  } | null>(null);

  const ambientZoomRef = useSlowZoomMount<HTMLDivElement>(1.08, 1.5);
  const leftCopyRef = useStaggeredText<HTMLElement>('.console-reveal', 0.05);
  const cardMaskRef = useMaskReveal<HTMLDivElement>('center', 0.08);

  useEffect(() => {
    if (urlInviteCode) {
      setInviteCode(urlInviteCode);
      setMode('signin');
    }
  }, [urlInviteCode]);

  useEffect(() => {
    if (authReady && !checkingAdmin && user && isAdmin) {
      navigate(nextRoute);
    }
  }, [authReady, checkingAdmin, user, isAdmin, navigate, nextRoute]);

  const handleGoogleSignIn = async () => {
    setActivationError(null);
    setSigningIn(true);
    try {
      const ok = await signInWithGoogle();
      if (ok) navigate(nextRoute);
    } finally {
      setSigningIn(false);
    }
  };

  const handleRecheckAccess = async () => {
    setActivationError(null);
    setRechecking(true);
    try {
      const ok = await recheckAdminAccess();
      if (ok) navigate(nextRoute);
    } finally {
      setRechecking(false);
    }
  };

  const handleActivateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setActivationError(null);
    const cleaned = inviteCode.trim().toUpperCase();
    if (!cleaned) {
      setActivationError('Enter the one-time invite code shared by your Principal Broker.');
      return;
    }
    if (!user) {
      showToast('Click "Continue with Google Workspace" first to verify your invited email.', 'info');
      return;
    }
    setActivating(true);
    try {
      const ok = await acceptBrokerInvite(cleaned);
      if (ok) {
        navigate(nextRoute);
      } else {
        setActivationError(
          'Could not verify this code for your signed-in Google account. Double-check the email and code with your Principal Broker.'
        );
      }
    } finally {
      setActivating(false);
    }
  };

  useEffect(() => {
    if (user?.email && !regEmail) {
      setRegEmail(user.email);
    }
    if (user?.displayName && !fullName) {
      setFullName(user.displayName);
    }
  }, [user, regEmail, fullName]);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    const check = validateBrokerAccessRequest({
      fullName,
      agencyName,
      email: regEmail,
      phone: regPhone,
      localities: regLocalities,
      reraId: regRera,
      notes: regNotes,
    });
    if (!check.ok || !check.normalized) {
      setRegError(check.error || 'Please check the highlighted fields and try again.');
      return;
    }
    setSubmittingReg(true);
    try {
      const payload = buildBrokerAccessEnquiryPayload(check.normalized);
      const id = await submitEnquiry(payload);
      setSubmittedRequest({
        refCode: formatAccessRequestRef(id),
        email: check.normalized.email,
        fullName: check.normalized.fullName,
      });
      setAgencyName('');
      setRegPhone('');
      setRegRera('');
      setRegNotes('');
    } catch {
      setRegError(
        'Could not submit your request right now. Please check your connection and try again.'
      );
    } finally {
      setSubmittingReg(false);
    }
  };

  const features = [
    {
      icon: 'verified_user',
      title: 'Centralized MahaRERA & Property Vault',
      desc: 'Cryptographically validated listings and digital inventory registers.',
    },
    {
      icon: 'view_kanban',
      title: 'Kanban Leads Pipeline & Site Visit Scheduler',
      desc: 'Automated WhatsApp dispatch, stage progression, and broker attribution.',
    },
    {
      icon: 'palette',
      title: 'Live White-Label Brand & Theme Sync',
      desc: 'Real-time theme engine propagating verified assets to client portals.',
    },
  ];

  const onboardingSteps = [
    {
      step: '01',
      title: 'Principal Broker sends invite',
      desc: 'Created under Agents & Team with your Google email and a one-time access code.',
    },
    {
      step: '02',
      title: 'Sign in with Google Workspace',
      desc: 'Use the exact Google email address your Principal Broker authorized.',
    },
    {
      step: '03',
      title: 'Activate once — no password needed',
      desc: 'Enter the invite code to unlock your CRM workspace permanently.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#171717] text-[#F7F5F0] flex flex-col justify-between relative overflow-x-hidden selection:bg-[#B99A68] selection:text-[#171717]">
      {/* Ambient Obsidian & Champagne Gold Backdrop */}
      <div
        ref={ambientZoomRef}
        className="console-ambient-bg absolute inset-0 pointer-events-none z-0"
        aria-hidden="true"
      />

      {/* Top Header Bar */}
      <header className="relative z-10 min-h-16 px-6 lg:px-14 py-3 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#171717]/80 backdrop-blur-md">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center gap-3.5 text-left focus-visible:outline-2 focus-visible:outline-[#B99A68] rounded"
        >
          <span className="w-10 h-10 rounded-[4px] bg-[#B99A68] flex items-center justify-center text-[#171717] shrink-0">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              apartment
            </span>
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-display text-2xl font-medium tracking-[-0.02em] text-white">
              {settings.companyName}
            </span>
            <span className="font-console-mono text-[10px] tracking-[0.16em] uppercase text-[#B99A68] mt-1">
              Agency CRM &amp; Brand Console
            </span>
          </span>
        </button>

        <div className="flex flex-wrap items-center gap-4 lg:gap-7 font-console-mono text-[11px] text-[#C7C2B9]">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-[4px] bg-[#216E4E]/20 border border-[#6EE7B7]/30 text-[#6EE7B7] whitespace-nowrap">
            Google SSO Active
          </span>
          <span className="tabular-nums whitespace-nowrap">
            MahaRERA: {settings.mahareraId}
          </span>
        </div>
      </header>

      {/* Main Two-Column Console Core */}
      <main className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto px-6 lg:px-14 py-6 lg:py-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Presentation Side */}
        <section
          ref={leftCopyRef}
          aria-label="Platform overview"
          className="lg:col-span-6 flex flex-col justify-between gap-8"
        >
          <div className="flex flex-col gap-5">
            <div className="console-reveal font-console-mono text-[11px] uppercase tracking-[0.18em] text-[#B99A68] flex items-center gap-3">
              <span className="w-7 h-px bg-[#B99A68] shrink-0" aria-hidden="true" />
              <span>Private Brokerage Hub</span>
            </div>

            <h1 className="console-reveal font-display text-5xl sm:text-6xl xl:text-[60px] font-medium leading-[1.06] tracking-[-0.025em] text-white text-balance">
              Command Your Real Estate Practice.
            </h1>

            <p className="console-reveal text-[15px] leading-[1.68] text-[#B8B3AA] max-w-[520px]">
              Manage MahaRERA-verified inventory, route buyer enquiries in real time, and publish
              updates directly to your custom-branded storefront across Vashi, Nerul, Seawoods,
              Kharghar, and Powai.
            </p>

            <div className="flex flex-col gap-3 pt-1">
              {features.map((item) => (
                <div
                  key={item.title}
                  className="console-reveal bg-[#1F1E1C]/90 border border-white/10 rounded-[6px] px-5 py-4 flex items-center gap-4 hover:border-[#B99A68]/45 transition-colors duration-200"
                >
                  <span className="w-11 h-11 rounded-[4px] bg-[#2A2825] border border-[#B99A68]/25 flex items-center justify-center text-[#B99A68] shrink-0">
                    <span className="material-symbols-outlined text-[21px]" aria-hidden="true">
                      {item.icon}
                    </span>
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-[14px] font-semibold text-white leading-snug">
                      {item.title}
                    </h2>
                    <p className="text-xs text-[#A39E95] mt-0.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
            <span className="text-[13px] font-medium text-[#E8E3DA]">
              Navi Mumbai · Mumbai · Thane · MMR Regional Portal
            </span>
            <span className="font-console-mono text-[11px] px-3 py-1 rounded-[4px] bg-[#B99A68]/12 border border-[#B99A68]/35 text-[#B99A68] whitespace-nowrap">
              MahaRERA Registered Agency
            </span>
          </div>
        </section>

        {/* Right Auth Terminal Side */}
        <section className="lg:col-span-6 flex justify-center lg:justify-end">
          <div
            ref={cardMaskRef}
            className="w-full max-w-[560px] bg-[#1F1E1C]/95 border border-white/12 rounded-[8px] p-6 sm:p-7 backdrop-blur-xl flex flex-col gap-4"
            style={{
              boxShadow:
                '0 24px 60px -12px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(185, 154, 104, 0.14)',
            }}
          >
            <div>
              <h2 className="font-display text-3xl sm:text-[32px] leading-tight font-medium tracking-[-0.02em] text-white">
                {mode === 'signin' ? 'Access Agency Console' : 'Request Broker Access'}
              </h2>
              <p className="text-[13px] text-[#A39E95] mt-0.5">
                {mode === 'signin'
                  ? 'Passwordless Google sign-in protected by one-time broker invitations'
                  : `Submit your advisor details to request an invite to ${settings.companyName}'s CRM console`}
              </p>
            </div>

            {/* Mode Switcher with smooth layoutId slider */}
            <div
              role="tablist"
              aria-label="Console access mode"
              className="grid grid-cols-2 bg-[#141413] p-1 rounded-[4px] border border-white/10 gap-1"
            >
              {(
                [
                  { id: 'signin', label: 'Broker Sign In' },
                  { id: 'register', label: 'Request Access' },
                ] as const
              ).map((tab) => {
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setMode(tab.id);
                      setActivationError(null);
                    }}
                    className={`relative py-2 px-3 text-[13px] font-medium rounded-[3px] transition-colors whitespace-nowrap ${
                      active ? 'text-[#171717]' : 'text-[#A39E95] hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="login-mode-pill"
                        className="absolute inset-0 rounded-[3px] bg-[#B99A68]"
                        transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
            {mode === 'signin' ? (
              <motion.div
                key="mode-signin"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col gap-4"
              >
                {/* Invite-link banner before sign-in */}
                {!user && urlInviteCode && (
                  <div className="p-3.5 rounded-[4px] bg-[#216E4E]/20 border border-[#6EE7B7]/30 text-xs text-[#F7F5F0] flex items-start gap-3">
                    <span className="material-symbols-outlined text-[20px] text-[#6EE7B7] shrink-0">
                      mark_email_read
                    </span>
                    <div>
                      <p className="font-semibold text-[#6EE7B7]">
                        Invite code detected: {urlInviteCode}
                      </p>
                      <p className="text-[rgba(247,245,240,0.75)] mt-0.5 leading-relaxed">
                        Sign in with Google below using the exact email address your Principal
                        Broker invited to activate your console.
                      </p>
                    </div>
                  </div>
                )}

                {/* Signed-in user WITH matching Pending invite */}
                {user && !isAdmin && pendingInvite && (
                  <form
                    onSubmit={handleActivateInvite}
                    className="p-5 rounded-[6px] bg-[#216E4E]/20 border border-[#6EE7B7]/35 flex flex-col gap-4"
                  >
                    <div className="flex items-start gap-3">
                      <span className="w-10 h-10 rounded-[4px] bg-[#216E4E]/30 border border-[#6EE7B7]/30 text-[#6EE7B7] flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[20px]">verified</span>
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-white">
                          Welcome, {pendingInvite.name}
                        </p>
                        <p className="text-xs text-[#C7C2B9] mt-0.5">
                          Active invite found for{' '}
                          <span className="text-white font-medium">{user.email}</span> (
                          {pendingInvite.role}).
                        </p>
                      </div>
                    </div>

                    <label className="flex flex-col gap-1.5">
                      <span className="font-console-mono text-[10px] uppercase tracking-[0.1em] text-[#C7C2B9]">
                        One-Time Broker Invite Code
                      </span>
                      <input
                        type="text"
                        required
                        value={inviteCode}
                        onChange={(e) => {
                          setInviteCode(e.target.value.toUpperCase());
                          setActivationError(null);
                        }}
                        placeholder="AUR-XXXXXX"
                        className="w-full h-11 bg-[#141413] border border-[#6EE7B7]/35 rounded-[4px] px-4 text-sm font-console-mono tracking-[0.14em] uppercase text-white placeholder:text-white/30 focus:outline-none focus:border-[#B99A68]"
                      />
                    </label>

                    {activationError && (
                      <p className="text-xs text-[#FCA5A5] leading-relaxed">{activationError}</p>
                    )}

                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <button
                        type="submit"
                        disabled={activating}
                        className="flex-1 h-11 rounded-[4px] bg-[#B99A68] text-[#171717] text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#cbb081] transition-colors disabled:opacity-60"
                      >
                        {activating ? 'Activating...' : 'Activate Broker Console'}
                        <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void signOut()}
                        className="h-11 px-4 rounded-[4px] border border-white/15 text-xs font-medium text-[#E8E3DA] hover:bg-white/5 transition-colors"
                      >
                        Switch Account
                      </button>
                    </div>
                  </form>
                )}

                {/* Auth verification state */}
                {(!authReady || checkingAdmin) && (
                  <div className="p-4 rounded-[4px] bg-[#141413] border border-white/10 text-xs text-[#C7C2B9] flex items-center gap-3">
                    <span className="w-4 h-4 border-2 border-[#B99A68]/30 border-t-[#B99A68] rounded-full animate-spin shrink-0" />
                    <span>Verifying your Google Workspace session and CRM role...</span>
                  </div>
                )}

                {/* Signed-in user WITHOUT matching invite */}
                {authReady && !checkingAdmin && user && !isAdmin && !pendingInvite && (
                  <div className="p-4 rounded-[4px] bg-[#B99A68]/10 border border-[#B99A68]/35 text-xs text-[#F7F5F0] flex flex-col gap-3">
                    <div className="flex items-start gap-2.5">
                      <span className="material-symbols-outlined text-[18px] text-[#B99A68] shrink-0 mt-0.5">
                        info
                      </span>
                      <div>
                        <p className="font-semibold text-white">
                          {lastInviteStatus === 'Revoked'
                            ? `Console access revoked for ${user.email}`
                            : lastInviteStatus === 'Accepted'
                            ? `Access needs renewal for ${user.email}`
                            : `No pending invite found for ${user.email}`}
                        </p>
                        <p className="text-[#C7C2B9] leading-relaxed mt-1">
                          {lastInviteStatus === 'Revoked'
                            ? 'Your previous invite or admin session was revoked. Ask your Principal Broker to re-issue an invite under Agents & Team.'
                            : lastInviteStatus === 'Accepted'
                            ? 'Your invite was previously accepted, but this account is no longer on the active admin roster. Ask your Principal Broker to re-invite you.'
                            : 'Ask your Principal Broker to open Agents & Team and issue an invite to this exact Google email, or approve your Request Access submission in Enquiries.'}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => void handleRecheckAccess()}
                        disabled={rechecking}
                        className="px-3.5 py-2 rounded-[4px] bg-[#B99A68] text-[#171717] font-semibold hover:bg-[#cbb081] transition-colors disabled:opacity-60"
                      >
                        {rechecking ? 'Checking...' : 'Check Access Status'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void signOut()}
                        className="text-[#B99A68] font-semibold hover:underline"
                      >
                        Sign out &amp; switch account
                      </button>
                    </div>
                  </div>
                )}

                {/* Primary Google Workspace SSO Button */}
                {!pendingInvite && (
                  <button
                    type="button"
                    onClick={() => void handleGoogleSignIn()}
                    disabled={signingIn}
                    className="w-full h-12 rounded-[4px] bg-white text-[#171717] text-sm font-semibold flex items-center justify-center gap-3 shadow-sm hover:bg-[#F7F5F0] transition-colors disabled:opacity-60"
                  >
                    <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      />
                    </svg>
                    {signingIn
                      ? 'Authenticating...'
                      : user
                      ? 'Sign in with a Different Google Account'
                      : 'Continue with Google Workspace'}
                  </button>
                )}

                <div className="flex items-center gap-3">
                  <span className="flex-1 h-px bg-white/10" />
                  <span className="font-console-mono text-[10px] uppercase tracking-[0.12em] text-[#9C968C]">
                    How new broker access works
                  </span>
                  <span className="flex-1 h-px bg-white/10" />
                </div>

                {/* Honest 3-step onboarding walkthrough */}
                <div className="bg-[#141413] border border-white/10 rounded-[6px] p-4 flex flex-col gap-3">
                  {onboardingSteps.map((item) => (
                    <div key={item.step} className="flex items-start gap-3">
                      <span className="font-console-mono text-[10px] font-medium px-2 py-0.5 rounded-[3px] bg-[#B99A68]/12 border border-[#B99A68]/35 text-[#B99A68] shrink-0">
                        {item.step}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-white leading-snug">
                          {item.title}
                        </p>
                        <p className="text-xs text-[#9C968C] leading-relaxed mt-0.5">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            ) : submittedRequest ? (
              <motion.div
                key="mode-submitted"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="p-5 rounded-[6px] bg-[#216E4E]/18 border border-[#6EE7B7]/30 flex flex-col gap-4"
              >
                <div className="flex items-start gap-3">
                  <span className="w-10 h-10 rounded-[4px] bg-[#216E4E]/30 border border-[#6EE7B7]/30 text-[#6EE7B7] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[22px]">mark_email_read</span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-white">
                      Access request submitted
                    </p>
                    <p className="text-xs text-[#C7C2B9] mt-0.5 leading-relaxed">
                      Sent to your Principal Broker for approval under{' '}
                      <strong className="text-white">Agents &amp; Team</strong> and{' '}
                      <strong className="text-white">Enquiries</strong>.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-[4px] bg-[#141413] border border-white/10 flex flex-col gap-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#9C968C]">Reference ID</span>
                    <span className="font-console-mono font-semibold text-[#B99A68] tracking-wider">
                      {submittedRequest.refCode}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#9C968C]">Applicant</span>
                    <span className="text-white font-medium truncate">
                      {submittedRequest.fullName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#9C968C]">Google Email</span>
                    <span className="text-white font-medium truncate">
                      {submittedRequest.email}
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-[#B8B3AA] leading-relaxed">
                  No account is unlocked yet. Once approved, your Principal Broker will share a
                  one-time invite code (<span className="font-console-mono text-[#B99A68]">AUR-XXXXXX</span>)
                  linked to <strong className="text-white">{submittedRequest.email}</strong>.
                  Return to <strong>Broker Sign In</strong> with that Google account to activate.
                </p>

                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setMode('signin')}
                    className="flex-1 h-10 rounded-[4px] bg-[#B99A68] text-[#171717] text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#cbb081] transition-colors"
                  >
                    Back to Broker Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedRequest(null);
                      setRegError(null);
                    }}
                    className="h-10 px-4 rounded-[4px] border border-white/15 text-xs font-medium text-[#E8E3DA] hover:bg-white/5 transition-colors"
                  >
                    Submit Another
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.form
                key="mode-register"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                onSubmit={handleRegisterSubmit}
                className="flex flex-col gap-2.5"
                noValidate
              >
                <div className="px-3 py-2 rounded-[4px] bg-[#141413] border border-white/10 text-[11px] text-[#B8B3AA] leading-snug">
                  For new brokers &amp; advisors without an invite code yet. Approval creates your
                  team profile and unlocks CRM login with a one-time Google SSO code.
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="flex flex-col gap-1">
                    <span className="font-console-mono text-[10px] uppercase tracking-[0.08em] text-[#A39E95]">
                      Your Full Name *
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        setRegError(null);
                      }}
                      placeholder="e.g. Ananya Deshmukh"
                      className="w-full h-10 bg-[#141413] border border-white/12 rounded-[4px] px-3 text-[13px] text-white placeholder:text-white/30 focus:outline-none focus:border-[#B99A68] transition-colors"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-console-mono text-[10px] uppercase tracking-[0.08em] text-[#A39E95]">
                      Agency / Team (Optional)
                    </span>
                    <input
                      type="text"
                      maxLength={80}
                      value={agencyName}
                      onChange={(e) => setAgencyName(e.target.value)}
                      placeholder="e.g. Crestline Advisory"
                      className="w-full h-10 bg-[#141413] border border-white/12 rounded-[4px] px-3 text-[13px] text-white placeholder:text-white/30 focus:outline-none focus:border-[#B99A68] transition-colors"
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-1">
                  <span className="font-console-mono text-[10px] uppercase tracking-[0.08em] text-[#A39E95]">
                    Google Email for Sign-In *
                  </span>
                  <input
                    type="email"
                    required
                    maxLength={160}
                    value={regEmail}
                    onChange={(e) => {
                      setRegEmail(e.target.value);
                      setRegError(null);
                    }}
                    placeholder="broker@youragency.in"
                    className="w-full h-10 bg-[#141413] border border-white/12 rounded-[4px] px-3 text-[13px] text-white placeholder:text-white/30 focus:outline-none focus:border-[#B99A68] transition-colors"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="flex flex-col gap-1">
                    <span className="font-console-mono text-[10px] uppercase tracking-[0.08em] text-[#A39E95]">
                      Phone / WhatsApp *
                    </span>
                    <input
                      type="tel"
                      required
                      maxLength={40}
                      value={regPhone}
                      onChange={(e) => {
                        setRegPhone(e.target.value);
                        setRegError(null);
                      }}
                      placeholder="+91 98200 11223"
                      className="w-full h-10 bg-[#141413] border border-white/12 rounded-[4px] px-3 text-[13px] text-white placeholder:text-white/30 tabular-nums focus:outline-none focus:border-[#B99A68] transition-colors"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-console-mono text-[10px] uppercase tracking-[0.08em] text-[#A39E95]">
                      MahaRERA ID (Optional)
                    </span>
                    <input
                      type="text"
                      maxLength={40}
                      value={regRera}
                      onChange={(e) => {
                        setRegRera(e.target.value.toUpperCase());
                        setRegError(null);
                      }}
                      placeholder="A5170000XXXX"
                      className="w-full h-10 bg-[#141413] border border-white/12 rounded-[4px] px-3 text-[13px] font-console-mono uppercase text-white placeholder:text-white/30 tabular-nums focus:outline-none focus:border-[#B99A68] transition-colors"
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-1">
                  <span className="font-console-mono text-[10px] uppercase tracking-[0.08em] text-[#A39E95]">
                    Primary Localities
                  </span>
                  <input
                    type="text"
                    maxLength={100}
                    value={regLocalities}
                    onChange={(e) => setRegLocalities(e.target.value)}
                    placeholder="e.g. Vashi, Nerul, Seawoods"
                    className="w-full h-10 bg-[#141413] border border-white/12 rounded-[4px] px-3 text-[13px] text-white placeholder:text-white/30 focus:outline-none focus:border-[#B99A68] transition-colors"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-console-mono text-[10px] uppercase tracking-[0.08em] text-[#A39E95]">
                    Note for Principal Broker (Optional)
                  </span>
                  <textarea
                    rows={2}
                    maxLength={600}
                    value={regNotes}
                    onChange={(e) => setRegNotes(e.target.value)}
                    placeholder="Role, specialization, or who referred you..."
                    className="w-full bg-[#141413] border border-white/12 rounded-[4px] px-3 py-2 text-[13px] text-white placeholder:text-white/30 resize-none focus:outline-none focus:border-[#B99A68] transition-colors"
                  />
                </label>

                {regError && (
                  <div className="px-3 py-2 rounded-[4px] bg-[#8C2525]/25 border border-[#E4BBBB]/40 text-xs text-[#FECACA] flex items-center gap-2">
                    <span className="material-symbols-outlined text-[16px] shrink-0">
                      error
                    </span>
                    <span>{regError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submittingReg}
                  className="w-full h-11 rounded-[4px] bg-[#B99A68] text-[#171717] text-sm font-semibold flex items-center justify-center gap-2 mt-0.5 hover:bg-[#cbb081] transition-colors disabled:opacity-60"
                >
                  {submittingReg ? 'Submitting Request...' : 'Submit Access Request'}
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </button>
              </motion.form>
            )}
            </AnimatePresence>

            {/* Security Callout */}
            <div className="p-3 rounded-[4px] bg-[#141413] border border-[#B99A68]/25 flex gap-3 items-start">
              <span className="material-symbols-outlined text-[#B99A68] text-[18px] shrink-0 mt-0.5">
                shield
              </span>
              <div>
                <h3 className="text-[11px] font-semibold text-white">
                  Zero-Password Google Authentication
                </h3>
                <p className="text-[11px] leading-snug text-[#9C968C] mt-0.5">
                  No passwords are stored. Every session uses Google SSO bound to an invite
                  approved by your Principal Broker.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 min-h-14 px-6 lg:px-14 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-white/10 bg-[#171717]/90 backdrop-blur-md text-xs text-[#9C968C]">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 text-[#E8E3DA] font-medium hover:text-[#B99A68] transition-colors"
        >
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          Return to {settings.companyName} Public Website
        </button>
        <span className="text-center">Navi Mumbai · Mumbai · Thane — Invite-Only Google SSO</span>
        <span className="font-console-mono whitespace-nowrap">TLS 1.3 · Firebase Auth</span>
      </footer>
    </div>
  );
};
