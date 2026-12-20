import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { getInitials } from '../lib/utils';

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
    isAdmin,
    signOut,
    signInWithGoogle,
    hasFirestoreSeeded,
    seedStarterData,
    adminLoading,
  } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [seeding, setSeeding] = useState(false);

  const newEnquiriesCount = enquiries.filter((e) => e.status === 'New').length;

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
          count: properties.length,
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
          count: newEnquiriesCount || undefined,
        },
        { label: 'Leads CRM', icon: 'view_kanban', path: '/admin/leads', count: leads.length },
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

  const displayName = user?.displayName || 'Rohan Kulkarni';
  const initials = getInitials(displayName);

  const sidebarContent = (
    <div className="h-full flex flex-col bg-surface-container-low border-r border-outline-variant">
      <div className="px-5 h-16 flex items-center justify-between border-b border-outline-variant">
        <button
          type="button"
          onClick={() => navigate('/admin')}
          className="flex items-center gap-2.5 text-left"
        >
          <span className="w-8 h-8 rounded-lg bg-primary text-on-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[18px]">apartment</span>
          </span>
          <div className="flex flex-col leading-tight">
            <span className="font-headline text-sm font-bold text-on-surface truncate max-w-[140px]">
              {settings.companyName}
            </span>
            <span className="text-[11px] text-on-surface-variant">Agency CRM</span>
          </div>
        </button>
        <button
          type="button"
          onClick={() => navigate('/')}
          title="Open Public Website"
          className="w-8 h-8 rounded-lg hover:bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-primary"
        >
          <span className="material-symbols-outlined text-[18px]">open_in_new</span>
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-5" aria-label="CRM navigation">
        {navGroups.map((group) => (
          <div key={group.label} className="flex flex-col gap-1">
            <p className="px-3 text-[11px] font-semibold tracking-wider text-on-surface-variant/80 mb-1">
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
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <span className="material-symbols-outlined text-[18px] shrink-0">
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.count !== undefined && (
                    <span
                      className={`text-[11px] font-semibold tabular-nums ${
                        active ? 'text-on-primary/90' : 'text-on-surface-variant'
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

      <div className="p-3 border-t border-outline-variant flex flex-col gap-2">
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <span className="w-9 h-9 rounded-full bg-primary text-on-primary text-xs font-semibold flex items-center justify-center shrink-0">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-on-surface truncate">{displayName}</p>
            <p className="text-[11px] text-on-surface-variant truncate">
              {isAdmin ? 'Principal Broker' : 'Viewer'}
            </p>
          </div>
          {user && (
            <button
              type="button"
              onClick={() => void signOut()}
              title="Sign Out"
              className="w-8 h-8 rounded-lg hover:bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-error"
            >
              <span className="material-symbols-outlined text-[18px]">logout</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[80vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-surface-container-lowest/95 backdrop-blur-sm border-b border-outline-variant px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden w-9 h-9 rounded-lg border border-outline-variant flex items-center justify-center"
            >
              <span className="material-symbols-outlined text-[20px]">menu</span>
            </button>
            <form onSubmit={handleGlobalSearch} className="hidden sm:flex items-center relative">
              <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3">
                search
              </span>
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search properties, leads, or IDs..."
                className="w-64 md:w-80 pl-9 pr-3 py-2 rounded-lg bg-surface-container-low border border-outline-variant text-sm text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none focus:border-primary"
              />
            </form>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {user && isAdmin && !hasFirestoreSeeded && !adminLoading && (
              <button
                type="button"
                onClick={handleSeed}
                disabled={seeding}
                className="px-3 py-2 rounded-lg border border-accent bg-warning-container/40 text-on-surface text-xs font-medium hover:bg-warning-container/70 transition-colors whitespace-nowrap disabled:opacity-60"
              >
                {seeding ? 'Syncing...' : 'Sync Starter Data'}
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/admin/enquiries')}
              aria-label="View enquiries"
              className="w-9 h-9 rounded-lg border border-outline-variant bg-surface-container-lowest hover:bg-surface-container flex items-center justify-center text-on-surface-variant relative"
            >
              <span className="material-symbols-outlined text-[19px]">notifications</span>
              {newEnquiriesCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-error text-on-error text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {newEnquiriesCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin/properties/new')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-medium hover:bg-primary-container transition-colors whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              Add Property
            </button>
          </div>
        </header>

        {!user || !isAdmin ? (
          <div className="p-6 max-w-2xl mx-auto my-12 w-full">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-8 flex flex-col gap-4 items-start">
              <span className="w-12 h-12 rounded-lg bg-primary text-on-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]">lock</span>
              </span>
              <h1 className="font-headline text-2xl font-semibold text-on-surface">
                {user ? 'Admin Access Required' : 'Sign in to manage Agency CRM'}
              </h1>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                {user
                  ? `Signed in as ${user.email}. This account is not currently registered as an administrator in Firestore.`
                  : 'Authenticate with Google using an authorized administrator account to access live listings, enquiries, CRM leads, and brand settings.'}
              </p>
              <div className="flex items-center gap-3 pt-2">
                {!user && (
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    className="px-5 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-medium hover:bg-primary-container transition-colors"
                  >
                    Sign in with Google
                  </button>
                )}
                {user && (
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    className="px-5 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-medium hover:bg-primary-container transition-colors"
                  >
                    Switch Account
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="px-5 py-2.5 rounded-lg border border-outline-variant text-sm font-medium text-on-surface hover:bg-surface-container transition-colors"
                >
                  Back to Website
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-6 lg:p-8 max-w-[1400px] w-full mx-auto flex flex-col gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="font-headline text-2xl lg:text-[28px] font-semibold text-on-surface tracking-tight">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-sm text-on-surface-variant mt-1">{subtitle}</p>
                )}
              </div>
              {actions && <div className="flex items-center gap-2.5 shrink-0">{actions}</div>}
            </div>
            {children}
          </div>
        )}
      </div>
    </div>
  );
};
