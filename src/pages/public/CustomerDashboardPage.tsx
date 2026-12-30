import React, { useEffect, useMemo, useState } from 'react';
import {
  LayoutGrid,
  Heart,
  Search,
  MessageSquare,
  CalendarDays,
  Settings,
  LogOut,
  Trash2,
  ArrowUpRight,
  ShieldCheck,
} from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { PropertyCard } from '../../components/PropertyCard';
import { useApp } from '../../context/AppContext';
import {
  useStaggeredText,
  useKineticRule,
  usePanelTransition,
} from '../../hooks/useAnimations';
import { CLIENT_PREFS_KEY, MY_ENQUIRIES_KEY } from '../../lib/enquiryHelpers';

type DashboardTab = 'overview' | 'saved' | 'searches' | 'enquiries' | 'appointments' | 'profile';

interface RecentSearch {
  label: string;
  path: string;
  date: string;
}

interface LocalEnquiry {
  title: string;
  locality: string;
  purpose: string;
  date: string;
}

const RECENT_SEARCHES_KEY = 'aurelia_recent_searches_v1';

export const CustomerDashboardPage: React.FC = () => {
  const {
    user,
    authReady,
    isAdmin,
    signOut,
    publishedProperties,
    favorites,
    navigate,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<DashboardTab>('overview');
  const [recentSearches, setRecentSearches] = useState<RecentSearch[]>([]);
  const [localEnquiries, setLocalEnquiries] = useState<LocalEnquiry[]>([]);
  const [preferredCity, setPreferredCity] = useState('Navi Mumbai');
  const [preferredBudget, setPreferredBudget] = useState('₹2 Cr – ₹5 Cr');

  const headerRef = useStaggeredText<HTMLDivElement>('.acct-reveal', 0.04);
  const headerRuleRef = useKineticRule<HTMLDivElement>(0.08);
  const tabPanelRef = usePanelTransition<HTMLElement>(tab, { y: 14, duration: 0.44, blur: 4 });

  useEffect(() => {
    try {
      const rs = JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY) || '[]') as RecentSearch[];
      if (Array.isArray(rs)) setRecentSearches(rs);
    } catch {
      setRecentSearches([]);
    }
    try {
      const eq = JSON.parse(localStorage.getItem(MY_ENQUIRIES_KEY) || '[]') as LocalEnquiry[];
      if (Array.isArray(eq)) setLocalEnquiries(eq);
    } catch {
      setLocalEnquiries([]);
    }
    try {
      const prefs = JSON.parse(localStorage.getItem(CLIENT_PREFS_KEY) || 'null') as {
        preferredCity?: string;
        preferredBudget?: string;
      } | null;
      if (prefs?.preferredCity) setPreferredCity(prefs.preferredCity);
      if (prefs?.preferredBudget) setPreferredBudget(prefs.preferredBudget);
    } catch {
      // ignore invalid saved preferences
    }
  }, []);

  const savedProperties = useMemo(
    () => publishedProperties.filter((p) => favorites.includes(p.id)),
    [publishedProperties, favorites]
  );

  const clearSearches = () => {
    localStorage.removeItem(RECENT_SEARCHES_KEY);
    setRecentSearches([]);
    showToast('Recent search history cleared.');
  };

  const navItems: { id: DashboardTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'saved', label: 'Saved Properties', icon: Heart },
    { id: 'searches', label: 'Recent Searches', icon: Search },
    { id: 'enquiries', label: 'Enquiries', icon: MessageSquare },
    { id: 'appointments', label: 'Appointments', icon: CalendarDays },
    { id: 'profile', label: 'Profile Settings', icon: Settings },
  ];

  const handleSavePrefs = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      localStorage.setItem(
        CLIENT_PREFS_KEY,
        JSON.stringify({ preferredCity, preferredBudget })
      );
      showToast('Client preferences saved on this device.');
    } catch {
      showToast('Unable to save preferences.', 'error');
    }
  };

  return (
    <PublicLayout>
      <section className="pt-28 pb-20 px-6 lg:px-10 min-h-[82vh]">
        <div className="max-w-[1380px] mx-auto">
          {/* Top Header */}
          <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 mb-10">
            <div ref={headerRuleRef} className="absolute inset-x-0 bottom-0 h-px bg-[#E8E3DA]" aria-hidden="true" />
            <div ref={headerRef} className="space-y-2">
              <p className="acct-reveal text-[11px] uppercase tracking-[0.22em] text-[#B99A68]">
                Private Client Portal
              </p>
              <h1 className="acct-reveal font-display text-3xl sm:text-4xl font-normal text-[#171717]">
                {user
                  ? `Welcome, ${user.displayName?.split(' ')[0] || 'Client'}`
                  : 'Your Saved Collection'}
              </h1>
              <p className="acct-reveal text-sm text-[#77736D]">
                {user
                  ? user.email
                  : 'Browse your saved homes and recent searches locally, or sign in with your email to sync your profile.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="inline-flex items-center gap-2 border border-[#171717] px-5 py-2.5 text-xs uppercase tracking-[0.14em] text-[#171717] hover:bg-[#171717] hover:text-white transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Agency CRM
                </button>
              )}
              {authReady && !user ? (
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="bg-[#171717] text-white px-6 py-2.5 text-xs uppercase tracking-[0.16em] font-medium hover:bg-[#B99A68] hover:text-[#171717] transition-colors cursor-pointer"
                >
                  Sign In
                </button>
              ) : user ? (
                <button
                  type="button"
                  onClick={() => void signOut('/')}
                  className="inline-flex items-center gap-2 border border-[#E8E3DA] bg-white px-5 py-2.5 text-xs uppercase tracking-[0.14em] text-[#77736D] hover:text-[#171717] hover:border-[#171717] transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Sidebar Navigation */}
            <aside className="lg:col-span-3 space-y-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left text-xs uppercase tracking-[0.13em] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#171717] text-white'
                        : 'text-[#77736D] hover:bg-white hover:text-[#171717]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? 'text-[#B99A68]' : ''}`} />
                    <span className="flex-1">{item.label}</span>
                    {item.id === 'saved' && savedProperties.length > 0 && (
                      <span className="font-mono text-[11px] opacity-75">
                        {savedProperties.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </aside>

            {/* Main Panel */}
            <main ref={tabPanelRef} className="lg:col-span-9 min-h-[420px]">
              {tab === 'overview' && (
                <div className="space-y-10">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                    {[
                      {
                        label: 'Saved Residences',
                        value: String(savedProperties.length),
                        action: () => setTab('saved'),
                      },
                      {
                        label: 'Recent Searches',
                        value: String(recentSearches.length),
                        action: () => setTab('searches'),
                      },
                      {
                        label: 'Device Enquiries',
                        value: String(localEnquiries.length),
                        action: () => setTab('enquiries'),
                      },
                    ].map((kpi) => (
                      <button
                        key={kpi.label}
                        type="button"
                        onClick={kpi.action}
                        className="bg-white border border-[#E8E3DA] p-7 text-left hover:border-[#B99A68] transition-colors cursor-pointer"
                      >
                        <p className="font-mono text-3xl font-medium text-[#171717] tabular-nums">
                          {kpi.value}
                        </p>
                        <p className="text-xs uppercase tracking-[0.14em] text-[#77736D] mt-2">
                          {kpi.label}
                        </p>
                      </button>
                    ))}
                  </div>

                  {savedProperties.length > 0 ? (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <h2 className="font-display text-2xl text-[#171717]">
                          Shortlisted Residences
                        </h2>
                        <button
                          type="button"
                          onClick={() => setTab('saved')}
                          className="text-xs uppercase tracking-[0.14em] text-[#B99A68] hover:text-[#171717] cursor-pointer"
                        >
                          View All
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {savedProperties.slice(0, 2).map((prop) => (
                          <PropertyCard key={prop.id} property={prop} />
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white border border-[#E8E3DA] p-10 text-center space-y-4">
                      <Heart className="w-8 h-8 text-[#B99A68] mx-auto stroke-[1.5]" />
                      <h2 className="font-display text-2xl text-[#171717]">
                        Begin Your Shortlist
                      </h2>
                      <p className="text-sm text-[#77736D] max-w-md mx-auto">
                        Tap the heart icon on any residence across our portfolio to compare homes
                        side by side here.
                      </p>
                      <button
                        type="button"
                        onClick={() => navigate('/properties')}
                        className="inline-flex items-center gap-2 bg-[#171717] text-white px-6 py-3 text-xs uppercase tracking-[0.16em] hover:bg-[#B99A68] hover:text-[#171717] transition-colors cursor-pointer"
                      >
                        Browse Properties
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {tab === 'saved' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-2xl text-[#171717]">Saved Properties</h2>
                    <span className="font-mono text-xs text-[#77736D]">
                      {savedProperties.length} saved
                    </span>
                  </div>
                  {savedProperties.length === 0 ? (
                    <div className="bg-white border border-[#E8E3DA] p-12 text-center space-y-4">
                      <p className="text-sm text-[#77736D]">
                        You have not saved any residences yet.
                      </p>
                      <button
                        type="button"
                        onClick={() => navigate('/properties')}
                        className="bg-[#171717] text-white px-6 py-3 text-xs uppercase tracking-[0.16em] hover:bg-[#B99A68] hover:text-[#171717] transition-colors cursor-pointer"
                      >
                        Explore Listings
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {savedProperties.map((prop) => (
                        <PropertyCard key={prop.id} property={prop} />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'searches' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-2xl text-[#171717]">Recent Searches</h2>
                    {recentSearches.length > 0 && (
                      <button
                        type="button"
                        onClick={clearSearches}
                        className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.12em] text-[#77736D] hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Clear History
                      </button>
                    )}
                  </div>
                  {recentSearches.length === 0 ? (
                    <div className="bg-white border border-[#E8E3DA] p-10 text-center space-y-3">
                      <p className="text-sm text-[#77736D]">
                        Your recent homepage searches will appear here automatically.
                      </p>
                      <button
                        type="button"
                        onClick={() => navigate('/')}
                        className="text-xs uppercase tracking-[0.14em] text-[#171717] underline underline-offset-4 hover:text-[#B99A68] cursor-pointer"
                      >
                        Start a Search
                      </button>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#E8E3DA] bg-white border border-[#E8E3DA]">
                      {recentSearches.map((item) => (
                        <button
                          key={item.path}
                          type="button"
                          onClick={() => navigate(item.path)}
                          className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left hover:bg-[#F7F5F0] transition-colors cursor-pointer"
                        >
                          <div>
                            <p className="text-sm font-medium text-[#171717]">{item.label}</p>
                            <p className="font-mono text-[11px] text-[#77736D] mt-1">{item.date}</p>
                          </div>
                          <ArrowUpRight className="w-4 h-4 text-[#B99A68] shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'enquiries' && (
                <div className="space-y-6">
                  <div className="space-y-1">
                    <h2 className="font-display text-2xl text-[#171717]">Enquiry History</h2>
                    <p className="text-xs text-[#77736D]">
                      For client privacy, full CRM enquiry records are restricted to authorized
                      advisors. Below are submissions sent from this browser.
                    </p>
                  </div>
                  {localEnquiries.length === 0 ? (
                    <div className="bg-white border border-[#E8E3DA] p-10 text-center space-y-4">
                      <p className="text-sm text-[#77736D]">
                        No enquiries submitted from this browser yet.
                      </p>
                      <button
                        type="button"
                        onClick={() => navigate('/contact')}
                        className="bg-[#171717] text-white px-6 py-3 text-xs uppercase tracking-[0.16em] hover:bg-[#B99A68] hover:text-[#171717] transition-colors cursor-pointer"
                      >
                        Contact Advisory Desk
                      </button>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#E8E3DA] bg-white border border-[#E8E3DA]">
                      {localEnquiries.map((eq, idx) => (
                        <div key={`${eq.title}-${idx}`} className="px-6 py-5 flex items-start justify-between gap-4">
                          <div>
                            <p className="text-sm font-medium text-[#171717]">{eq.title}</p>
                            <p className="text-xs text-[#77736D] mt-1">
                              {eq.locality} · {eq.purpose}
                            </p>
                          </div>
                          <span className="font-mono text-[11px] text-[#77736D] shrink-0">
                            {eq.date}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'appointments' && (
                <div className="bg-white border border-[#E8E3DA] p-10 space-y-5">
                  <CalendarDays className="w-8 h-8 text-[#B99A68] stroke-[1.5]" />
                  <h2 className="font-display text-2xl text-[#171717]">Private Site Visits</h2>
                  <p className="text-sm text-[#77736D] max-w-lg leading-relaxed">
                    Schedule an in-person tour or live video walkthrough directly from any property
                    page or via our private consultation desk. Confirmed slots are coordinated by
                    your assigned advisor via WhatsApp and phone.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/contact?intent=visit')}
                    className="bg-[#171717] text-white px-6 py-3 text-xs uppercase tracking-[0.16em] hover:bg-[#B99A68] hover:text-[#171717] transition-colors cursor-pointer"
                  >
                    Book a Private Viewing
                  </button>
                </div>
              )}

              {tab === 'profile' && (
                <form
                  onSubmit={handleSavePrefs}
                  className="bg-white border border-[#E8E3DA] p-8 sm:p-10 space-y-6 max-w-2xl"
                >
                  <h2 className="font-display text-2xl text-[#171717]">Profile & Preferences</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-[11px] uppercase tracking-[0.14em] text-[#77736D] mb-2">
                        Account Name
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={user?.displayName || 'Guest Browser'}
                        className="w-full bg-[#F7F5F0] border border-[#E8E3DA] px-4 py-3 text-sm text-[#77736D]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-[0.14em] text-[#77736D] mb-2">
                        Verified Email
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={user?.email || 'Not signed in'}
                        className="w-full bg-[#F7F5F0] border border-[#E8E3DA] px-4 py-3 text-sm text-[#77736D]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-[0.14em] text-[#77736D] mb-2">
                        Preferred Micro-Market
                      </label>
                      <select
                        value={preferredCity}
                        onChange={(e) => setPreferredCity(e.target.value)}
                        className="w-full bg-[#F7F5F0] border border-[#E8E3DA] px-4 py-3 text-sm text-[#222222] focus:outline-none focus:border-[#B99A68]"
                      >
                        <option>Navi Mumbai</option>
                        <option>Powai & Central Mumbai</option>
                        <option>Thane West</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-[0.14em] text-[#77736D] mb-2">
                        Target Budget Band
                      </label>
                      <select
                        value={preferredBudget}
                        onChange={(e) => setPreferredBudget(e.target.value)}
                        className="w-full bg-[#F7F5F0] border border-[#E8E3DA] px-4 py-3 text-sm text-[#222222] focus:outline-none focus:border-[#B99A68]"
                      >
                        <option>Under ₹2 Cr</option>
                        <option>₹2 Cr – ₹5 Cr</option>
                        <option>₹5 Cr – ₹10 Cr</option>
                        <option>₹10 Cr+</option>
                      </select>
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="bg-[#171717] text-white px-7 py-3 text-xs uppercase tracking-[0.16em] hover:bg-[#B99A68] hover:text-[#171717] transition-colors cursor-pointer"
                  >
                    Save Preferences
                  </button>
                </form>
              )}
            </main>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
