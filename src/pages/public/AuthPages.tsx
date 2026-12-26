import React, { useState } from 'react';
import { ShieldCheck, ArrowLeft, Lock, Mail, Sparkles } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { SafeImage } from '../../components/SafeImage';
import { useApp } from '../../context/AppContext';
import { LUXURY_IMAGES } from '../../assets/luxuryImages';
import {
  useMaskReveal,
  useSlowZoomMount,
  useStaggeredText,
} from '../../hooks/useAnimations';

interface AuthShellProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

const AuthShell: React.FC<AuthShellProps> = ({ eyebrow, title, subtitle, children }) => {
  const { navigate } = useApp();
  const photoMaskRef = useMaskReveal<HTMLDivElement>('left', 0.04);
  const photoZoomRef = useSlowZoomMount<HTMLDivElement>(1.08, 1.3);
  const formCopyRef = useStaggeredText<HTMLDivElement>('.auth-reveal', 0.08);

  return (
    <PublicLayout>
      <section className="pt-28 pb-20 lg:pt-32 lg:pb-24 px-6 lg:px-10 min-h-[82vh] flex items-center">
        <div className="max-w-[1160px] mx-auto w-full grid grid-cols-1 lg:grid-cols-12 bg-white border border-[#E8E3DA] overflow-hidden">
          <div
            ref={photoMaskRef}
            className="hidden lg:block lg:col-span-5 relative bg-[#171717] min-h-[540px] overflow-hidden"
          >
            <div ref={photoZoomRef} className="w-full h-full">
              <SafeImage
                src={LUXURY_IMAGES.villaExterior}
                alt="Aurelia Estates private client residence"
                className="w-full h-full object-cover opacity-80"
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-[#171717] via-[#171717]/30 to-transparent" />
            <div className="absolute bottom-8 inset-x-8 text-white space-y-3">
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#B99A68]">
                Private Client Access
              </p>
              <p className="font-display text-2xl leading-snug">
                Curate your saved residences, compare micro-markets, and revisit private viewings.
              </p>
            </div>
          </div>

          <div
            ref={formCopyRef}
            className="lg:col-span-7 p-8 sm:p-12 lg:p-14 flex flex-col justify-center space-y-7"
          >
            <button
              type="button"
              onClick={() => navigate('/')}
              className="auth-reveal inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#77736D] hover:text-[#171717] w-fit cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Home
            </button>

            <div className="space-y-2">
              <p className="auth-reveal text-[11px] uppercase tracking-[0.2em] text-[#B99A68]">{eyebrow}</p>
              <h1 className="auth-reveal font-display text-3xl sm:text-4xl font-normal text-[#171717]">
                {title}
              </h1>
              <p className="auth-reveal text-sm text-[#77736D] leading-relaxed">{subtitle}</p>
            </div>

            <div className="auth-reveal">{children}</div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export const LoginPage: React.FC = () => {
  const { user, signInWithGoogle, navigate, isAdmin } = useApp();
  const [loading, setLoading] = useState(false);

  const handleGoogle = async () => {
    setLoading(true);
    try {
      const ok = await signInWithGoogle();
      if (ok) navigate('/account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Client Sign In"
      title="Welcome Back"
      subtitle="Sign in with your verified Google account to access your saved residences, search history, and private client dashboard."
    >
      {user ? (
        <div className="bg-[#F7F5F0] border border-[#E8E3DA] p-6 space-y-4">
          <p className="text-sm text-[#222222]">
            Signed in as <span className="font-medium">{user.displayName || user.email}</span>
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('/account')}
              className="bg-[#171717] text-white px-6 py-3 text-xs uppercase tracking-[0.16em] hover:bg-[#B99A68] hover:text-[#171717] transition-colors cursor-pointer"
            >
              Open Client Dashboard
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="border border-[#171717] text-[#171717] px-6 py-3 text-xs uppercase tracking-[0.16em] hover:bg-[#171717] hover:text-white transition-colors cursor-pointer"
              >
                Agency CRM
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <button
            type="button"
            disabled={loading}
            onClick={handleGoogle}
            className="w-full flex items-center justify-center gap-3 bg-[#171717] text-white py-4 px-6 text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#B99A68] hover:text-[#171717] transition-colors disabled:opacity-50 cursor-pointer"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.18v2.73h5.51c-.24 1.4-1.66 4.1-5.51 4.1-3.32 0-6.03-2.75-6.03-6.13s2.71-6.13 6.03-6.13c1.89 0 3.16.81 3.88 1.5l2.64-2.55C17.01 3.06 14.81 2.1 12.17 2.1 6.72 2.1 2.3 6.52 2.3 11.97s4.42 9.87 9.87 9.87c5.69 0 9.46-4 9.46-9.64 0-.65-.07-1.1-.28-1.1Z"
              />
            </svg>
            {loading ? 'Connecting Google...' : 'Continue with Google'}
          </button>

          <div className="bg-[#F7F5F0] border border-[#E8E3DA] p-4 flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-[#B99A68] shrink-0 mt-0.5" />
            <p className="text-xs text-[#77736D] leading-relaxed">
              This portal uses Google Sign-In via Firebase Authentication for instant, passwordless
              security. Direct email/password sign-in is disabled in this environment.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E8E3DA] text-xs text-[#77736D]">
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="hover:text-[#171717] underline underline-offset-4 cursor-pointer"
            >
              Create a client account
            </button>
            <button
              type="button"
              onClick={() => navigate('/forgot-password')}
              className="hover:text-[#171717] underline underline-offset-4 cursor-pointer"
            >
              Password & access help
            </button>
          </div>

          <div className="text-xs text-[#77736D]">
            Are you a broker or administrator?{' '}
            <button
              type="button"
              onClick={() => navigate('/admin/login')}
              className="text-[#171717] font-medium hover:text-[#B99A68] underline underline-offset-4 cursor-pointer"
            >
              Open Agency Console Login
            </button>
          </div>
        </div>
      )}
    </AuthShell>
  );
};

export const RegisterPage: React.FC = () => {
  const { signInWithGoogle, navigate } = useApp();
  const [loading, setLoading] = useState(false);

  const handleJoin = async () => {
    setLoading(true);
    try {
      const ok = await signInWithGoogle();
      if (ok) navigate('/account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="New Client Membership"
      title="Create Your Portfolio Account"
      subtitle="Join Aurelia Estates in seconds with your verified Google account — no passwords to manage."
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-[#222222]">
          {[
            'Save favorite residences across sessions',
            'Revisit recent locality & budget searches',
            'Track enquiries sent from your device',
            'Direct priority access to private tours',
          ].map((perk) => (
            <div key={perk} className="flex items-start gap-2.5 bg-[#F7F5F0] border border-[#E8E3DA] p-3.5">
              <Sparkles className="w-3.5 h-3.5 text-[#B99A68] shrink-0 mt-0.5" />
              <span>{perk}</span>
            </div>
          ))}
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleJoin}
          className="w-full flex items-center justify-center gap-3 bg-[#171717] text-white py-4 px-6 text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#B99A68] hover:text-[#171717] transition-colors disabled:opacity-50 cursor-pointer"
        >
          {loading ? 'Creating Account...' : 'Register with Google'}
        </button>

        <p className="text-xs text-[#77736D] pt-2 border-t border-[#E8E3DA]">
          Already registered?{' '}
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="text-[#171717] font-medium underline underline-offset-4 hover:text-[#B99A68] cursor-pointer"
          >
            Sign in here
          </button>
        </p>
      </div>
    </AuthShell>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const { navigate } = useApp();

  return (
    <AuthShell
      eyebrow="Account Recovery"
      title="Password & Access Help"
      subtitle="Client and advisor access is protected through Google Sign-In rather than locally stored passwords."
    >
      <div className="space-y-6">
        <div className="bg-[#F7F5F0] border border-[#E8E3DA] p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-[#171717]">
            <Lock className="w-4 h-4 text-[#B99A68]" />
            <p className="text-sm font-medium">No Separate App Password Required</p>
          </div>
          <p className="text-xs text-[#77736D] leading-relaxed">
            If you cannot access your Google account, reset your password directly via Google Account
            Recovery (myaccount.google.com). Once restored, return here to sign in immediately.
          </p>
        </div>

        <div className="bg-[#F7F5F0] border border-[#E8E3DA] p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-[#171717]">
            <Mail className="w-4 h-4 text-[#B99A68]" />
            <p className="text-sm font-medium">Broker Invite Code Issue?</p>
          </div>
          <p className="text-xs text-[#77736D] leading-relaxed">
            New brokers activate CRM access using a one-time invite code issued by an administrator
            in the Agents & Team screen, paired with their invited Google email.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="bg-[#171717] text-white px-7 py-3.5 text-xs uppercase tracking-[0.16em] font-medium hover:bg-[#B99A68] hover:text-[#171717] transition-colors cursor-pointer"
          >
            Return to Sign In
          </button>
          <button
            type="button"
            onClick={() => navigate('/contact')}
            className="border border-[#E8E3DA] text-[#171717] px-7 py-3.5 text-xs uppercase tracking-[0.16em] hover:border-[#171717] transition-colors cursor-pointer"
          >
            Contact Advisory Desk
          </button>
        </div>
      </div>
    </AuthShell>
  );
};
