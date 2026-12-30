import React, { useState } from 'react';
import {
  ShieldCheck,
  ArrowLeft,
  Lock,
  Mail,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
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
      <section className="pt-28 pb-16 sm:pb-20 lg:pt-32 lg:pb-24 px-4 sm:px-6 lg:px-10 min-h-[82vh] flex items-center">
        <div className="max-w-[1160px] mx-auto w-full grid grid-cols-1 lg:grid-cols-12 bg-white border border-[#E8E3DA] overflow-hidden">
          <div
            ref={photoMaskRef}
            className="hidden lg:block lg:col-span-5 relative bg-[#171717] min-h-[560px] overflow-hidden"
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
            className="lg:col-span-7 p-6 sm:p-12 lg:p-14 flex flex-col justify-center space-y-7"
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
              <p className="auth-reveal text-[11px] uppercase tracking-[0.2em] text-[#B99A68]">
                {eyebrow}
              </p>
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
  const {
    user,
    signInWithEmail,
    resendConfirmationEmail,
    signOut,
    navigate,
    isAdmin,
  } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNeedsConfirmation(false);
    setLoading(true);
    try {
      const result = await signInWithEmail(email, password);
      if (result.ok) {
        navigate(result.isAdmin ? '/admin' : '/account');
      } else {
        setError(result.error || 'Unable to sign in.');
        setNeedsConfirmation(Boolean(result.needsConfirmation));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      await resendConfirmationEmail(email, '#/login');
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Client Sign In"
      title="Welcome Back"
      subtitle="Sign in with your email address and password to access your saved residences, searches, and private client dashboard."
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
            <button
              type="button"
              onClick={() => void signOut('/')}
              className="border border-[#E8E3DA] text-[#77736D] px-5 py-3 text-xs uppercase tracking-[0.16em] hover:border-[#171717] hover:text-[#171717] transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-[11px] uppercase tracking-[0.14em] text-[#77736D] font-medium">
                Email Address
              </span>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#9C968C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError(null);
                  }}
                  placeholder="you@example.com"
                  className="w-full h-12 bg-[#F7F5F0] border border-[#E8E3DA] pl-10 pr-4 text-sm text-[#171717] placeholder:text-[#9C968C] focus:outline-none focus:border-[#B99A68] transition-colors"
                />
              </div>
            </label>

            <label className="block space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] uppercase tracking-[0.14em] text-[#77736D] font-medium">
                  Password
                </span>
                <button
                  type="button"
                  onClick={() => navigate('/forgot-password')}
                  className="text-[11px] text-[#77736D] hover:text-[#171717] underline underline-offset-4 cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#9C968C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError(null);
                  }}
                  placeholder="Enter your password"
                  className="w-full h-12 bg-[#F7F5F0] border border-[#E8E3DA] pl-10 pr-11 text-sm text-[#171717] placeholder:text-[#9C968C] focus:outline-none focus:border-[#B99A68] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#77736D] hover:text-[#171717] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>
          </div>

          {error && (
            <div className="bg-[#FDF2F2] border border-[#E4BBBB] p-3.5 flex items-start gap-2.5 text-xs text-[#8C2525]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-2 flex-1">
                <p className="leading-relaxed">{error}</p>
                {needsConfirmation && email.trim() && (
                  <button
                    type="button"
                    disabled={resending}
                    onClick={() => void handleResend()}
                    className="font-semibold underline underline-offset-4 hover:text-[#171717] disabled:opacity-60 cursor-pointer"
                  >
                    {resending ? 'Sending verification link...' : 'Resend confirmation email'}
                  </button>
                )}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-[#171717] text-white py-4 px-6 text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#B99A68] hover:text-[#171717] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E8E3DA] text-xs text-[#77736D]">
            <span>
              New to Aurelia Estates?{' '}
              <button
                type="button"
                onClick={() => navigate('/register')}
                className="text-[#171717] font-medium hover:text-[#B99A68] underline underline-offset-4 cursor-pointer"
              >
                Create an account
              </button>
            </span>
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
        </form>
      )}
    </AuthShell>
  );
};

export const RegisterPage: React.FC = () => {
  const { signUpWithEmail, resendConfirmationEmail, navigate } = useApp();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const result = await signUpWithEmail(email, password, fullName, '#/login');
      if (!result.ok) {
        setError(result.error || 'Could not create your account.');
        return;
      }
      if (result.needsConfirmation) {
        setConfirmationEmail(email.trim().toLowerCase());
      } else {
        navigate('/account');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!confirmationEmail) return;
    setResending(true);
    try {
      await resendConfirmationEmail(confirmationEmail, '#/login');
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell
      eyebrow="New Client Membership"
      title="Create Your Account"
      subtitle="Register with your email and password to save residences, revisit searches, and manage your advisory enquiries."
    >
      {confirmationEmail ? (
        <div className="space-y-6">
          <div className="bg-[#F2F7F4] border border-[#BFD8C8] p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-[#216E4E]">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <p className="text-sm font-medium">Check your email to confirm your account</p>
            </div>
            <p className="text-xs text-[#4F5B54] leading-relaxed">
              We sent a verification link to <strong className="text-[#171717]">{confirmationEmail}</strong>.
              Open the link to activate your account, then return here to sign in.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="bg-[#171717] text-white px-7 py-3.5 text-xs uppercase tracking-[0.16em] font-medium hover:bg-[#B99A68] hover:text-[#171717] transition-colors cursor-pointer"
            >
              Go to Sign In
            </button>
            <button
              type="button"
              disabled={resending}
              onClick={() => void handleResend()}
              className="border border-[#E8E3DA] text-[#171717] px-6 py-3.5 text-xs uppercase tracking-[0.16em] hover:border-[#171717] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {resending ? 'Sending...' : 'Resend Link'}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <label className="block space-y-1.5">
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#77736D] font-medium">
              Full Name
            </span>
            <input
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                setError(null);
              }}
              placeholder="e.g. Rohan Kulkarni"
              className="w-full h-11 bg-[#F7F5F0] border border-[#E8E3DA] px-4 text-sm text-[#171717] placeholder:text-[#9C968C] focus:outline-none focus:border-[#B99A68] transition-colors"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#77736D] font-medium">
              Email Address
            </span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError(null);
              }}
              placeholder="you@example.com"
              className="w-full h-11 bg-[#F7F5F0] border border-[#E8E3DA] px-4 text-sm text-[#171717] placeholder:text-[#9C968C] focus:outline-none focus:border-[#B99A68] transition-colors"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-[11px] uppercase tracking-[0.14em] text-[#77736D] font-medium">
                Password
              </span>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError(null);
                  }}
                  placeholder="Min. 8 characters"
                  className="w-full h-11 bg-[#F7F5F0] border border-[#E8E3DA] pl-4 pr-10 text-sm text-[#171717] placeholder:text-[#9C968C] focus:outline-none focus:border-[#B99A68] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#77736D] hover:text-[#171717] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>

            <label className="block space-y-1.5">
              <span className="text-[11px] uppercase tracking-[0.14em] text-[#77736D] font-medium">
                Confirm Password
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setError(null);
                }}
                placeholder="Re-enter password"
                className="w-full h-11 bg-[#F7F5F0] border border-[#E8E3DA] px-4 text-sm text-[#171717] placeholder:text-[#9C968C] focus:outline-none focus:border-[#B99A68] transition-colors"
              />
            </label>
          </div>

          {error && (
            <div className="bg-[#FDF2F2] border border-[#E4BBBB] p-3.5 flex items-start gap-2.5 text-xs text-[#8C2525]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-[#171717] text-white py-4 px-6 text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#B99A68] hover:text-[#171717] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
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
        </form>
      )}
    </AuthShell>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const { sendPasswordResetEmail, navigate } = useApp();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await sendPasswordResetEmail(email);
      if (result.ok) {
        setSentTo(email.trim().toLowerCase());
      } else {
        setError(result.error || 'Could not send reset email.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Account Recovery"
      title="Reset Your Password"
      subtitle="Enter the email address associated with your account and we will send you a secure link to choose a new password."
    >
      {sentTo ? (
        <div className="space-y-6">
          <div className="bg-[#F2F7F4] border border-[#BFD8C8] p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-[#216E4E]">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <p className="text-sm font-medium">Password reset link sent</p>
            </div>
            <p className="text-xs text-[#4F5B54] leading-relaxed">
              If an account exists for <strong className="text-[#171717]">{sentTo}</strong>, you
              will receive an email with a link to reset your password shortly. Check your spam
              folder if it does not arrive within a minute.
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
              onClick={() => setSentTo(null)}
              className="border border-[#E8E3DA] text-[#171717] px-6 py-3.5 text-xs uppercase tracking-[0.16em] hover:border-[#171717] transition-colors cursor-pointer"
            >
              Send Again
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <label className="block space-y-1.5">
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#77736D] font-medium">
              Email Address
            </span>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#9C968C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError(null);
                }}
                placeholder="you@example.com"
                className="w-full h-12 bg-[#F7F5F0] border border-[#E8E3DA] pl-10 pr-4 text-sm text-[#171717] placeholder:text-[#9C968C] focus:outline-none focus:border-[#B99A68] transition-colors"
              />
            </div>
          </label>

          {error && (
            <div className="bg-[#FDF2F2] border border-[#E4BBBB] p-3.5 flex items-start gap-2.5 text-xs text-[#8C2525]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={loading}
              className="bg-[#171717] text-white px-8 py-3.5 text-xs uppercase tracking-[0.16em] font-medium hover:bg-[#B99A68] hover:text-[#171717] transition-colors disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Sending Link...' : 'Send Reset Link'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="border border-[#E8E3DA] text-[#171717] px-7 py-3.5 text-xs uppercase tracking-[0.16em] hover:border-[#171717] transition-colors cursor-pointer"
            >
              Back to Sign In
            </button>
          </div>

          <div className="bg-[#F7F5F0] border border-[#E8E3DA] p-4 flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-[#B99A68] shrink-0 mt-0.5" />
            <p className="text-xs text-[#77736D] leading-relaxed">
              Brokers needing a fresh CRM invite code should contact the Principal Broker via the{' '}
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="text-[#171717] underline underline-offset-4 cursor-pointer"
              >
                Advisory Desk
              </button>
              .
            </p>
          </div>
        </form>
      )}
    </AuthShell>
  );
};

export const ResetPasswordPage: React.FC = () => {
  const { user, authReady, isAdmin, updatePassword, navigate } = useApp();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updated, setUpdated] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const result = await updatePassword(newPassword);
      if (result.ok) {
        setUpdated(true);
      } else {
        setError(result.error || 'Could not update password.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Security Update"
      title="Set a New Password"
      subtitle="Choose a strong password (at least 8 characters) to secure your Aurelia Estates account."
    >
      {updated ? (
        <div className="space-y-6">
          <div className="bg-[#F2F7F4] border border-[#BFD8C8] p-6 space-y-2">
            <div className="flex items-center gap-2.5 text-[#216E4E]">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <p className="text-sm font-medium">Password updated</p>
            </div>
            <p className="text-xs text-[#4F5B54] leading-relaxed">
              Your new password is active immediately. Continue to your portal below.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate(isAdmin ? '/admin' : '/account')}
              className="bg-[#171717] text-white px-7 py-3.5 text-xs uppercase tracking-[0.16em] font-medium hover:bg-[#B99A68] hover:text-[#171717] transition-colors cursor-pointer"
            >
              {isAdmin ? 'Open Agency CRM' : 'Open Client Dashboard'}
            </button>
          </div>
        </div>
      ) : authReady && !user ? (
        <div className="space-y-5">
          <div className="bg-[#F7F5F0] border border-[#E8E3DA] p-5 text-xs text-[#77736D] leading-relaxed">
            This password reset link is missing or has expired. Request a fresh link to set a new
            password.
          </div>
          <button
            type="button"
            onClick={() => navigate('/forgot-password')}
            className="bg-[#171717] text-white px-7 py-3.5 text-xs uppercase tracking-[0.16em] font-medium hover:bg-[#B99A68] hover:text-[#171717] transition-colors cursor-pointer"
          >
            Request New Reset Link
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <label className="block space-y-1.5">
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#77736D] font-medium">
              New Password
            </span>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  setError(null);
                }}
                placeholder="Min. 8 characters"
                className="w-full h-12 bg-[#F7F5F0] border border-[#E8E3DA] pl-4 pr-11 text-sm text-[#171717] placeholder:text-[#9C968C] focus:outline-none focus:border-[#B99A68] transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#77736D] hover:text-[#171717] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </label>

          <label className="block space-y-1.5">
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#77736D] font-medium">
              Confirm New Password
            </span>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                setError(null);
              }}
              placeholder="Re-enter new password"
              className="w-full h-12 bg-[#F7F5F0] border border-[#E8E3DA] px-4 text-sm text-[#171717] placeholder:text-[#9C968C] focus:outline-none focus:border-[#B99A68] transition-colors"
            />
          </label>

          {error && (
            <div className="bg-[#FDF2F2] border border-[#E4BBBB] p-3.5 flex items-start gap-2.5 text-xs text-[#8C2525]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#171717] text-white py-4 px-6 text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#B99A68] hover:text-[#171717] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Updating Password...' : 'Update Password'}
          </button>
        </form>
      )}
    </AuthShell>
  );
};
