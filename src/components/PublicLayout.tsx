import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { formatWhatsAppUrl } from '../lib/utils';

interface PublicLayoutProps {
  children: React.ReactNode;
}

export const PublicLayout: React.FC<PublicLayoutProps> = ({ children }) => {
  const { navigate, route, settings } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: 'Home', path: '/' },
    { label: 'Buy', path: '/properties?purpose=buy' },
    { label: 'Rent', path: '/properties?purpose=rent' },
    { label: 'Commercial', path: '/properties?purpose=commercial' },
    { label: 'About', path: '/about' },
  ];

  const isActive = (path: string) => {
    if (path === '/') return route === '/';
    const base = path.split('?')[0];
    return route.startsWith(base) && (path.includes('?') ? route === path : !route.includes('?'));
  };

  const whatsappLink = formatWhatsAppUrl(
    settings.whatsapp,
    `Hi ${settings.companyName}, I would like to speak with a local property advisor.`
  );

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-md border-b border-outline-variant/60">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-primary rounded-lg"
          >
            <span className="w-9 h-9 rounded-lg bg-primary text-on-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                apartment
              </span>
            </span>
            <span className="font-headline text-lg font-bold tracking-tight text-primary">
              {settings.companyName}
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-6" aria-label="Primary navigation">
            {navLinks.map((link) => (
              <button
                key={link.label}
                type="button"
                onClick={() => navigate(link.path)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b-2 ${
                  isActive(link.path)
                    ? 'text-primary border-primary'
                    : 'text-on-surface-variant border-transparent hover:text-primary'
                }`}
              >
                {link.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href={whatsappLink}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-medium hover:bg-primary-container transition-colors whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                chat
              </span>
              WhatsApp
            </a>
            <button
              type="button"
              onClick={() => navigate('/admin/login')}
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors whitespace-nowrap shrink-0"
              title="Agency CRM Portal"
            >
              Admin
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
              className="md:hidden w-10 h-10 rounded-lg border border-outline-variant flex items-center justify-center text-on-surface"
            >
              <span className="material-symbols-outlined text-[20px]">
                {mobileOpen ? 'close' : 'menu'}
              </span>
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-outline-variant bg-surface px-6 py-4 flex flex-col gap-2">
            {navLinks.map((link) => (
              <button
                key={link.label}
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  navigate(link.path);
                }}
                className="text-left py-2 text-sm font-medium text-on-surface hover:text-primary"
              >
                {link.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                navigate('/admin/login');
              }}
              className="text-left py-2 text-sm font-medium text-on-surface-variant hover:text-primary"
            >
              Admin CRM
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-primary text-on-primary mt-auto">
        <div className="max-w-7xl mx-auto px-6 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-lg bg-primary-container text-on-primary flex items-center justify-center border border-on-primary/15">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  apartment
                </span>
              </span>
              <span className="font-headline text-lg font-bold tracking-tight">
                {settings.companyName}
              </span>
            </div>
            <p className="text-sm text-on-primary-container leading-relaxed">
              Independent real estate advisory serving Mumbai, Navi Mumbai, and Thane with verified
              residential and commercial listings.
            </p>
            <p className="text-xs text-on-primary-container tabular-nums">
              MahaRERA Reg: {settings.mahareraId}
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="font-headline text-sm font-semibold text-on-primary">
              Property Categories
            </h3>
            <div className="flex flex-col gap-2 text-sm text-on-primary-container">
              <button
                type="button"
                onClick={() => navigate('/properties?purpose=buy')}
                className="text-left hover:text-on-primary transition-colors"
              >
                Residential for Sale
              </button>
              <button
                type="button"
                onClick={() => navigate('/properties?purpose=rent')}
                className="text-left hover:text-on-primary transition-colors"
              >
                Flats for Rent
              </button>
              <button
                type="button"
                onClick={() => navigate('/properties?purpose=pg')}
                className="text-left hover:text-on-primary transition-colors"
              >
                PG &amp; Co-living
              </button>
              <button
                type="button"
                onClick={() => navigate('/properties?purpose=commercial')}
                className="text-left hover:text-on-primary transition-colors"
              >
                Commercial Spaces
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="font-headline text-sm font-semibold text-on-primary">
              Popular Localities
            </h3>
            <div className="flex flex-col gap-2 text-sm text-on-primary-container">
              <button
                type="button"
                onClick={() => navigate('/properties?locality=Vashi')}
                className="text-left hover:text-on-primary transition-colors"
              >
                Vashi &amp; Palm Beach Road
              </button>
              <button
                type="button"
                onClick={() => navigate('/properties?locality=Seawoods')}
                className="text-left hover:text-on-primary transition-colors"
              >
                Nerul &amp; Seawoods
              </button>
              <button
                type="button"
                onClick={() => navigate('/properties?locality=Kharghar')}
                className="text-left hover:text-on-primary transition-colors"
              >
                Kharghar &amp; Belapur
              </button>
              <button
                type="button"
                onClick={() => navigate('/properties?locality=Powai')}
                className="text-left hover:text-on-primary transition-colors"
              >
                Powai &amp; Thane West
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="font-headline text-sm font-semibold text-on-primary">
              Office &amp; Contact
            </h3>
            <p className="text-sm text-on-primary-container leading-relaxed">
              {settings.officeAddress}
            </p>
            <p className="text-sm text-on-primary tabular-nums">{settings.whatsapp}</p>
            <p className="text-sm text-on-primary-container">{settings.email}</p>
          </div>
        </div>

        <div className="border-t border-on-primary/15">
          <div className="max-w-7xl mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-on-primary-container">
            <span>© 2026 {settings.companyName}. All rights reserved.</span>
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => navigate('/about')}
                className="hover:text-on-primary transition-colors"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => navigate('/about')}
                className="hover:text-on-primary transition-colors"
              >
                Terms &amp; Conditions
              </button>
              <button
                type="button"
                onClick={() => navigate('/admin/login')}
                className="hover:text-on-primary transition-colors"
              >
                Agency CRM
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
