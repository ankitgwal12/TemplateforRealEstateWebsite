import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Menu, X, ArrowUpRight, User as UserIcon } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  useScrollProgressBarRef,
  useReveal,
  useKineticRule,
  setSmoothScrollPaused,
} from '../hooks/useAnimations';
import { formatWhatsAppUrl } from '../lib/utils';
import { EMAIL_REGEX, ENQUIRY_FIELD_LIMITS } from '../lib/enquiryHelpers';

interface PublicLayoutProps {
  children: React.ReactNode;
  transparentHero?: boolean;
}

export const PublicLayout: React.FC<PublicLayoutProps> = ({
  children,
  transparentHero = false,
}) => {
  const { navigate, route, settings, user, isAdmin, submitEnquiry, showToast } = useApp();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNews, setSubmittingNews] = useState(false);
  const progressBarRef = useScrollProgressBarRef<HTMLDivElement>();
  const footerRevealRef = useReveal<HTMLDivElement>({ y: 20, duration: 0.8 });
  const footerRuleRef = useKineticRule<HTMLDivElement>(0.08);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setSmoothScrollPaused(true);
    return () => {
      document.body.style.overflow = prev;
      setSmoothScrollPaused(false);
    };
  }, [mobileOpen]);

  const navLinks = [
    { label: 'Home', path: '/' },
    { label: 'Properties', path: '/properties' },
    { label: 'About', path: '/about' },
    { label: 'Contact', path: '/contact' },
  ];

  const isActive = (path: string) => {
    const clean = route.split('?')[0];
    if (path === '/') return clean === '/' || clean === '';
    return clean === path || clean.startsWith(`${path}/`);
  };

  const useLightText = transparentHero && !scrolled && !mobileOpen;

  const whatsappLink = formatWhatsAppUrl(
    settings.whatsapp,
    `Hi ${settings.companyName}, I would like to arrange a private property consultation.`
  );

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newsletterEmail.trim().toLowerCase();
    if (!EMAIL_REGEX.test(trimmed)) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    setSubmittingNews(true);
    try {
      await submitEnquiry({
        name: 'Journal Subscriber',
        phone: 'Not provided',
        email: trimmed,
        propertyTitle: 'Private Journal Subscription',
        propertyCode: 'JOURNAL',
        locality: 'MMR Portfolio',
        purpose: 'Newsletter',
        source: 'Website',
        message: `Subscribed to ${settings.companyName} private market releases.`,
      });
      setNewsletterEmail('');
    } catch {
      showToast('Unable to save your subscription right now. Please try again.', 'error');
    } finally {
      setSubmittingNews(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0] text-[#222222]">
      {/* Subtle top reading progress line (zero React re-renders via GPU scaleX) */}
      <div
        ref={progressBarRef}
        className="fixed top-0 left-0 right-0 h-[2px] z-[60] pointer-events-none origin-left bg-[#B99A68] will-change-transform"
        style={{ transform: 'scaleX(0)' }}
        aria-hidden="true"
      />

      {/* Top Navigation Bar — clean 3-zone contract */}
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          useLightText
            ? 'bg-gradient-to-b from-black/55 to-transparent border-b border-white/10 text-white'
            : 'bg-[#F7F5F0]/95 backdrop-blur-md border-b border-[#E8E3DA] text-[#222222]'
        }`}
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 h-20 flex items-center justify-between gap-3 sm:gap-8">
          {/* Zone 1: Single-line Serif Wordmark */}
          <button
            type="button"
            onClick={() => navigate('/')}
            className={`font-display text-lg sm:text-2xl font-medium tracking-[-0.02em] whitespace-nowrap truncate max-w-[210px] sm:max-w-none shrink min-w-0 focus-visible:outline-2 focus-visible:outline-[#B99A68] rounded ${
              useLightText ? 'text-white' : 'text-[#171717]'
            }`}
          >
            {settings.companyName}
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden lg:flex items-center gap-9" aria-label="Primary navigation">
            {navLinks.map((link) => {
              const active = isActive(link.path);
              return (
                <button
                  key={link.label}
                  type="button"
                  onClick={() => navigate(link.path)}
                  className={`relative text-[13px] font-medium tracking-[0.02em] whitespace-nowrap shrink-0 py-1 transition-colors ${
                    useLightText
                      ? active
                        ? 'text-white'
                        : 'text-white/80 hover:text-white'
                      : active
                      ? 'text-[#171717]'
                      : 'text-[#77736D] hover:text-[#171717]'
                  }`}
                >
                  {link.label}
                  {active && (
                    <motion.span
                      layoutId="nav-underline"
                      className="absolute inset-x-0 -bottom-0.5 h-px bg-[#B99A68]"
                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    />
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => navigate(user ? (isAdmin ? '/admin' : '/account') : '/login')}
              className={`inline-flex items-center gap-1.5 text-[13px] font-medium whitespace-nowrap shrink-0 py-1 transition-colors ${
                useLightText
                  ? 'text-white/85 hover:text-white'
                  : 'text-[#77736D] hover:text-[#171717]'
              }`}
            >
              <UserIcon className="w-3.5 h-3.5" aria-hidden="true" />
              {user ? (isAdmin ? 'CRM' : 'Account') : 'Sign In'}
            </button>
          </nav>

          {/* Zone 3: Single Primary Action + Mobile Drawer Toggle */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/contact?mode=list')}
              className={`hidden sm:inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium tracking-[0.03em] rounded-[4px] transition-all duration-200 whitespace-nowrap shrink-0 ${
                useLightText
                  ? 'bg-white text-[#171717] hover:bg-[#B99A68] hover:text-[#171717]'
                  : 'bg-[#171717] text-white hover:bg-[#B99A68] hover:text-[#171717]'
              }`}
            >
              List Your Property
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className={`lg:hidden w-10 h-10 rounded-[4px] border flex items-center justify-center transition-colors ${
                useLightText
                  ? 'border-white/30 text-white hover:bg-white/10'
                  : 'border-[#E8E3DA] text-[#171717] hover:bg-[#EAE4D9]'
              }`}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="lg:hidden overflow-hidden bg-[#F7F5F0] border-b border-[#E8E3DA] text-[#222222]"
            >
              <div className="px-6 py-6 flex flex-col gap-1">
                {navLinks.map((link) => (
                  <button
                    key={link.label}
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      navigate(link.path);
                    }}
                    className="text-left py-3 text-base font-display border-b border-[#E8E3DA]/70 text-[#222222] hover:text-[#B99A68] transition-colors"
                  >
                    {link.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate(user ? (isAdmin ? '/admin' : '/account') : '/login');
                  }}
                  className="text-left py-3 text-base font-display border-b border-[#E8E3DA]/70 text-[#222222] hover:text-[#B99A68]"
                >
                  {user ? (isAdmin ? 'Agency CRM Dashboard' : 'My Account') : 'Sign In / Register'}
                </button>
                <div className="pt-4 flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      navigate('/contact?mode=list');
                    }}
                    className="flex-1 py-3 px-4 rounded-[4px] bg-[#171717] text-white text-xs font-medium tracking-[0.04em]"
                  >
                    List Your Property
                  </button>
                  <a
                    href={whatsappLink}
                    target="_blank"
                    rel="noreferrer"
                    className="py-3 px-4 rounded-[4px] border border-[#E8E3DA] text-center text-xs font-medium text-[#222222]"
                  >
                    WhatsApp Advisory
                  </a>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">{children}</main>

      {/* Luxury Editorial Charcoal Footer */}
      <footer className="bg-[#171717] text-[#F7F5F0] mt-auto">
        <div
          ref={footerRevealRef}
          className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-20 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 sm:gap-12"
        >
          <div className="lg:col-span-4 flex flex-col gap-5">
            <span className="font-display text-2xl font-medium tracking-[-0.02em] text-white">
              {settings.companyName}
            </span>
            <p className="text-sm text-[#B8B3AA] leading-[1.7] max-w-sm">
              Private real estate advisory representing residences of architectural merit, waterfront
              penthouses, and Grade-A commercial mandates across Mumbai, Navi Mumbai, and Thane.
            </p>
            <p className="text-xs font-console-mono text-[#B99A68] tabular-nums">
              MahaRERA Reg: {settings.mahareraId}
            </p>
          </div>

          <div className="lg:col-span-2 flex flex-col gap-3">
            <h3 className="text-xs font-medium tracking-[0.12em] uppercase text-[#B99A68] mb-1">
              Explore
            </h3>
            {[
              { label: 'Buy Residences', path: '/properties?purpose=buy' },
              { label: 'Luxury Rentals', path: '/properties?purpose=rent' },
              { label: 'Commercial', path: '/properties?purpose=commercial' },
              { label: 'About Us', path: '/about' },
              { label: 'Contact Advisory', path: '/contact' },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => navigate(item.path)}
                className="text-left text-sm text-[#C7C2B9] hover:text-white transition-colors"
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="lg:col-span-2 flex flex-col gap-3">
            <h3 className="text-xs font-medium tracking-[0.12em] uppercase text-[#B99A68] mb-1">
              Enclaves
            </h3>
            {['Vashi', 'Seawoods', 'Nerul', 'Kharghar', 'Powai'].map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => navigate(`/properties?locality=${encodeURIComponent(loc)}`)}
                className="text-left text-sm text-[#C7C2B9] hover:text-white transition-colors"
              >
                {loc}
              </button>
            ))}
          </div>

          <div className="lg:col-span-4 flex flex-col gap-4">
            <h3 className="text-xs font-medium tracking-[0.12em] uppercase text-[#B99A68]">
              Private Journal
            </h3>
            <p className="text-sm text-[#B8B3AA] leading-relaxed">
              Receive quiet notifications on off-market residences and architectural launches.
            </p>
            <form onSubmit={handleNewsletter} className="flex flex-col sm:flex-row gap-2 w-full min-w-0">
              <input
                type="email"
                required
                maxLength={ENQUIRY_FIELD_LIMITS.email}
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                className="w-full min-w-0 sm:flex-1 h-11 px-4 rounded-[4px] bg-white/5 border border-white/15 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#B99A68]"
              />
              <button
                type="submit"
                disabled={submittingNews}
                className="w-full sm:w-auto shrink-0 px-5 h-11 rounded-[4px] bg-[#B99A68] text-[#171717] text-xs font-semibold hover:bg-[#cbb081] transition-colors whitespace-nowrap disabled:opacity-60 cursor-pointer"
              >
                {submittingNews ? 'Saving...' : 'Subscribe'}
              </button>
            </form>
            <div className="pt-2 text-xs text-[#A39E95] flex flex-col gap-1 min-w-0">
              <span className="break-words">{settings.officeAddress}</span>
              <span className="tabular-nums text-[#E8E3DA] break-words">
                {settings.whatsapp} · {settings.email}
              </span>
            </div>
          </div>
        </div>

        <div ref={footerRuleRef} className="border-t border-white/10">
          <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#9C968C]">
            <span className="text-center sm:text-left">
              © 2026 {settings.companyName}. Sample demonstration data included.
            </span>
            <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-5 gap-y-2.5">
              <button
                type="button"
                onClick={() => navigate('/about')}
                className="hover:text-white transition-colors"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => navigate('/about')}
                className="hover:text-white transition-colors"
              >
                Terms &amp; Conditions
              </button>
              <button
                type="button"
                onClick={() => navigate('/account')}
                className="hover:text-white transition-colors"
              >
                Client Portal
              </button>
              <button
                type="button"
                onClick={() => navigate('/admin/login')}
                className="text-[#B99A68] hover:text-white transition-colors"
              >
                Broker Console
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
