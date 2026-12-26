import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../context/AppContext';
import { getInitials } from '../lib/utils';
import {
  useCrmChoreography,
  useScrollProgressBarRef,
  setSmoothScrollPaused,
} from '../hooks/useAnimations';

interface AdminLayoutProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  title,
  subtitle,
  actions,
  children,
}) => {
  const {
    route,
    navigate,
    settings,
    properties,
    enquiries,
    leads,
    user,
    authReady,
    isAdmin,
    adminRole,
    checkingAdmin,
    signOut,
    signInWithGoogle,
    recheckAdminAccess,
    hasFirestoreSeeded,
    seedStarterData,
    adminLoading,
  } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    if (!sidebarOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setSmoothScrollPaused(true);
    return () => {
      document.body.style.overflow = prev;
      setSmoothScrollPaused(false);
    };
  }, [sidebarOpen]);

  const cleanRoute = route.split('?')[0];
  const crmContentRef = useCrmChoreography<HTMLDivElement>(cleanRoute);
  const progressBarRef = useScrollProgressBarRef<HTMLDivElement>();

  const newEnquiriesCount = isAdmin ? enquiries.filter((e) => e.status === 'New').length : 0;

  const navGroups = [
    {
      label: 'Overview',
      items: [
        { label: 'Dashboard', icon: 'dashboard', path: '/admin' },
        { label: 'Analytics', icon: 'monitoring', path: '/admin/analytics' },
      ],
    },
    {
      label: 'Inventory',
      items: [
        {
          label: 'Properties',
          icon: 'real_estate_agent',
          path: '/admin/properties',
          count: isAdmin ? properties.length : undefined,
        },
        { label: 'Add Property', icon: 'add_home', path: '/admin/properties/new' },
      ],
    },
    {
      label: 'CRM & Sales',
      items: [
        {
          label: 'Enquiries & Visits',
          icon: 'inbox',
          path: '/admin/enquiries',
          count: isAdmin && newEnquiriesCount > 0 ? newEnquiriesCount : undefined,
        },
        {
          label: 'Leads CRM',
          icon: 'view_kanban',
          path: '/admin/leads',
          count: isAdmin ? leads.length : undefined,
        },
        { label: 'Agents / Team', icon: 'badge', path: '/admin/agents' },
      ],
    },
    {
      label: 'Website & Brand',
      items: [
        { label: 'Website Content', icon: 'web', path: '/admin/content' },
        { label: 'Brand Settings', icon: 'settings', path: '/admin/settings' },
      ],
    },
  ];

  const isNavActive = (path: string) => {
    if (path === '/admin') return route === '/admin';
    if (path === '/admin/properties') {
      return route === '/admin/properties';
    }
    return route.startsWith(path);
  };

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchText.trim()) return;
    navigate(`/admin/properties?q=${encodeURIComponent(searchText.trim())}`);
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedStarterData();
    } finally {
      setSeeding(false);
    }
  };

  const displayName = user ? user.displayName || user.email || 'Authorized User' : 'Not Signed In';
  const initials = user ? getInitials(displayName) : '—';

  const sidebarContent = (
    <div className="h-full flex flex-col bg-[#171717] text-[#F7F5F0] border-r border-white/10">
      <div className="px-5 h-16 flex items-center justify-between border-b border-white/10">
        <button
          type="button"
          onClick={() => navigate('/admin')}
          className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-[#B99A68] rounded"
        >
          <span className="w-8 h-8 rounded-[4px] bg-[#B99A68] text-[#171717] flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[18px]">apartment</span>
          </span>
          <div className="flex flex-col leading-tight">
            <span className="font-display text-[15px] font-medium text-white truncate max-w-[140px] tracking-[-0.01em]">
              {settings.companyName}
            </span>
            <span className="text-[10px] font-console-mono uppercase tracking-[0.14em] text-[#B99A68]">
              Agency CRM
            </span>
          </div>
        </button>
        <button
          type="button"
          onClick={() => navigate('/')}
          title="Open Public Website"
          className="w-8 h-8 rounded-[4px] hover:bg-white/10 flex items-center justify-center text-[#C7C2B9] hover:text-[#B99A68] transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">open_in_new</span>
        </button>
      </div>

      <nav
        data-lenis-prevent
        className="flex-1 overflow-y-auto px-3 py-5 flex flex-col gap-5"
        aria-label="CRM navigation"
      >
        {navGroups.map((group) => (
          <div key={group.label} className="flex flex-col gap-1">
            <p className="px-3 text-[10px] font-console-mono uppercase tracking-[0.14em] text-[#9C968C] mb-1">
              {group.label}
            </p>
            {group.items.map((item) => {
              const active = isNavActive(item.path);
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => {
                    setSidebarOpen(false);
                    navigate(item.path);
                  }}
                  className={`relative w-full flex items-center justify-between gap-2 px-3 py-2 rounded-[4px] text-[13px] font-medium transition-colors duration-200 whitespace-nowrap ${
                    active
                      ? 'text-[#171717]'
                      : 'text-[#C7C2B9] hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="crm-sidebar-active"
                      className="absolute inset-0 rounded-[4px] bg-[#B99A68]"
                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2.5 truncate">
                    <span className="material-symbols-outlined text-[18px] shrink-0">
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.count !== undefined && (
                    <span
                      className={`relative z-10 text-[11px] font-console-mono font-semibold tabular-nums ${
                        active ? 'text-[#171717]' : 'text-[#B99A68]'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-white/10 flex flex-col gap-2">
        <button
          type="button"
          onClick={() => {
            setSidebarOpen(false);
            navigate('/');
          }}
          className="w-full flex items-center justify-between px-3 py-2 rounded-[4px] border border-white/10 text-xs font-medium text-[#E8E3DA] hover:border-[#B99A68] hover:text-[#B99A68] transition-colors"
        >
          <span>View Storefront</span>
          <span className="material-symbols-outlined text-[15px]">north_east</span>
        </button>
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <span className="w-9 h-9 rounded-full bg-white/10 border border-[#B99A68]/40 text-[#B99A68] text-xs font-semibold flex items-center justify-center shrink-0">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white truncate">{displayName}</p>
            <p className="text-[11px] text-[#9C968C] truncate">
              {isAdmin ? adminRole || 'Admin' : user ? 'Invite Required' : 'Sign in required'}
            </p>
          </div>
          {user && (
            <button
              type="button"
              onClick={() => void signOut()}
              title="Sign Out"
              className="w-8 h-8 rounded-[4px] hover:bg-white/10 flex items-center justify-center text-[#9C968C] hover:text-[#FCA5A5] transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">logout</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#222222] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
              onClick={() => setSidebarOpen(false)}
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-64 max-w-[82vw] h-full z-10 shadow-2xl"
            >
              {sidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-[#F7F5F0]/95 backdrop-blur-md border-b border-[#E8E3DA] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div
            ref={progressBarRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] origin-left bg-[#B99A68] will-change-transform"
            style={{ transform: 'scaleX(0)' }}
          />
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden w-9 h-9 rounded-[4px] border border-[#E8E3DA] bg-white flex items-center justify-center text-[#171717] hover:border-[#B99A68] transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">menu</span>
            </button>
            <div className="hidden xl:flex items-center gap-2 text-xs text-[#77736D] whitespace-nowrap shrink-0">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="hover:text-[#171717] transition-colors"
              >
                {settings.companyName}
              </button>
              <span aria-hidden="true">/</span>
              <span className="text-[#171717] font-medium truncate max-w-[180px]">{title}</span>
            </div>
            <form onSubmit={handleGlobalSearch} className="hidden sm:flex items-center relative">
              <span className="material-symbols-outlined text-[17px] text-[#77736D] absolute left-3">
                search
              </span>
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search properties, leads, or IDs..."
                className="w-56 md:w-72 pl-9 pr-3 py-1.5 rounded-[4px] bg-white border border-[#E8E3DA] text-[13px] text-[#222222] placeholder:text-[#77736D]/70 focus:outline-none focus:border-[#B99A68] transition-colors"
              />
            </form>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {user && isAdmin && !hasFirestoreSeeded && !adminLoading && (
              <button
                type="button"
                onClick={handleSeed}
                disabled={seeding}
                className="px-3 py-2 rounded-[4px] border border-[#B99A68] bg-[#F7F0E2] text-[#755928] text-xs font-medium hover:bg-[#EFE2C6] transition-colors whitespace-nowrap disabled:opacity-60"
              >
                {seeding ? 'Syncing...' : 'Sync Starter Data'}
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/admin/enquiries')}
              aria-label="View enquiries"
              className="w-9 h-9 rounded-[4px] border border-[#E8E3DA] bg-white hover:border-[#B99A68] hover:bg-[#F2EFE8] flex items-center justify-center text-[#222222] relative transition-colors"
            >
              <span className="material-symbols-outlined text-[19px]">notifications</span>
              {newEnquiriesCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-1 rounded-[4px] bg-[#A62626] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {newEnquiriesCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin/properties/new')}
              className="lux-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium tracking-[0.02em] whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              Add Property
            </button>
          </div>
        </header>

        {!authReady || checkingAdmin ? (
          <div className="p-6 max-w-2xl mx-auto my-16 w-full">
            <div className="relative overflow-hidden bg-white border border-[#E8E3DA] rounded-[6px] p-10 flex items-center gap-4">
              <span
                className="absolute top-0 inset-x-0 h-[2px] bg-[#B99A68]"
                aria-hidden="true"
              />
              <span className="w-6 h-6 border-2 border-[#171717]/20 border-t-[#B99A68] rounded-full animate-spin shrink-0" />
              <div>
                <p className="font-display text-lg font-medium text-[#171717]">
                  Verifying Agency Console Session
                </p>
                <p className="text-xs text-[#77736D] mt-0.5">
                  Checking your Google authentication and CMS permissions...
                </p>
              </div>
            </div>
          </div>
        ) : !user || !isAdmin ? (
          <div className="p-6 max-w-2xl mx-auto my-14 w-full">
            <div className="relative overflow-hidden bg-white border border-[#E8E3DA] rounded-[6px] p-8 sm:p-10 flex flex-col gap-5 items-start shadow-[0_18px_48px_-32px_rgba(23,23,23,0.18)]">
              <span
                className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#B99A68] via-[#DAC69E] to-transparent"
                aria-hidden="true"
              />
              <span className="w-12 h-12 rounded-[4px] bg-[#171717] text-[#B99A68] flex items-center justify-center border border-[#DAC69E]/30">
                <span className="material-symbols-outlined text-[24px]">lock</span>
              </span>
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-console-mono uppercase tracking-[0.14em] text-[#755928]">
                  Authorized Brokerage Access
                </span>
                <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#171717] tracking-[-0.01em]">
                  {user ? 'Activation Required' : 'Sign in to manage Agency CRM'}
                </h1>
              </div>
              <p className="text-sm text-[#57534E] leading-relaxed max-w-lg">
                {user
                  ? `Signed in as ${user.email}. If your Principal Broker shared an invite access code with you, open the Console Sign-In screen to activate your account.`
                  : 'Authenticate with Google using an invited broker account to access live listings, enquiries, CRM leads, and brand settings.'}
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                {!user && (
                  <>
                    <button
                      type="button"
                      onClick={() => void signInWithGoogle()}
                      className="lux-btn-primary px-5 py-2.5 rounded-[4px] text-xs font-medium tracking-[0.02em]"
                    >
                      Sign in with Google
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/admin/login?next=${encodeURIComponent(cleanRoute)}`)
                      }
                      className="lux-btn-ghost px-5 py-2.5 rounded-[4px] text-xs font-medium"
                    >
                      Open Console Login
                    </button>
                  </>
                )}
                {user && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/admin/login?next=${encodeURIComponent(cleanRoute)}`)
                      }
                      className="lux-btn-primary px-5 py-2.5 rounded-[4px] text-xs font-medium tracking-[0.02em]"
                    >
                      Enter Invite Code
                    </button>
                    <button
                      type="button"
                      onClick={() => void recheckAdminAccess()}
                      className="lux-btn-ghost px-5 py-2.5 rounded-[4px] text-xs font-medium"
                    >
                      Check Access Status
                    </button>
                    <button
                      type="button"
                      onClick={() => void signOut()}
                      className="lux-btn-ghost px-5 py-2.5 rounded-[4px] text-xs font-medium"
                    >
                      Switch Account
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="lux-btn-ghost px-5 py-2.5 rounded-[4px] text-xs font-medium"
                >
                  Back to Website
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div
            ref={crmContentRef}
            className="p-6 lg:p-8 max-w-[1400px] w-full mx-auto flex flex-col gap-6"
          >
            <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5">
              <div>
                <h1
                  data-crm-title
                  className="font-display text-2xl lg:text-[32px] leading-tight font-medium text-[#171717] tracking-[-0.015em]"
                >
                  {title}
                </h1>
                {subtitle && (
                  <p data-crm-subtitle className="text-sm text-[#77736D] mt-1">
                    {subtitle}
                  </p>
                )}
              </div>
              {actions && (
                <div data-crm-actions className="flex items-center gap-2.5 shrink-0">
                  {actions}
                </div>
              )}
              <div
                data-crm-rule
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-[#B99A68] via-[#E8E3DA] to-transparent"
              />
            </div>
            <div data-crm-body className="flex flex-col gap-6">
              {children}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
