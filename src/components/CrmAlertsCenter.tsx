import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  Bell,
  Building2,
  CalendarCheck,
  CalendarClock,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  FilePenLine,
  Handshake,
  Home,
  Inbox,
  Loader2,
  Mail,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  UserPlus,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  buildCrmAlerts,
  countUnreadAlerts,
  filterCrmAlerts,
  getAlertStorageKey,
  getAlertTabCounts,
  loadAlertPrefs,
  saveAlertPrefs,
  type CrmAlert,
  type CrmAlertFilterTab,
} from '../lib/crmAlerts';

const TABS: { id: CrmAlertFilterTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'enquiries', label: 'Enquiries' },
  { id: 'visits', label: 'Visits' },
  { id: 'leads', label: 'Pipeline' },
  { id: 'inventory', label: 'Portfolio' },
];

function getAlertVisual(alert: CrmAlert): {
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
  wellClass: string;
  priorityTextClass: string;
  priorityLabel: string;
} {
  const wellBase =
    alert.priority === 'urgent'
      ? 'bg-[#FDF2F2] border-[#E8C8C8] text-[#9B2222]'
      : alert.priority === 'action'
        ? 'bg-[#FAF4E6] border-[#E5D4AE] text-[#755928]'
        : 'bg-[#F5F2EC] border-[#E6E0D4] text-[#57534E]';

  const priorityTextClass =
    alert.priority === 'urgent'
      ? 'text-[#9B2222] font-semibold'
      : alert.priority === 'action'
        ? 'text-[#755928] font-medium'
        : 'text-[#77736D]';

  const priorityLabel =
    alert.priority === 'urgent' ? 'Urgent' : alert.priority === 'action' ? 'Action' : 'Update';

  switch (alert.kind) {
    case 'access-request':
      return { icon: ShieldAlert, wellClass: wellBase, priorityTextClass, priorityLabel };
    case 'owner-mandate':
      return { icon: Home, wellClass: wellBase, priorityTextClass, priorityLabel };
    case 'newsletter':
      return { icon: Mail, wellClass: wellBase, priorityTextClass, priorityLabel };
    case 'visit-pending':
      return { icon: CalendarClock, wellClass: wellBase, priorityTextClass, priorityLabel };
    case 'visit-today':
      return { icon: CalendarCheck, wellClass: wellBase, priorityTextClass, priorityLabel };
    case 'lead-negotiation':
      return { icon: Handshake, wellClass: wellBase, priorityTextClass, priorityLabel };
    case 'lead-followup':
      return { icon: Clock, wellClass: wellBase, priorityTextClass, priorityLabel };
    case 'property-negotiation':
      return { icon: Building2, wellClass: wellBase, priorityTextClass, priorityLabel };
    case 'property-draft':
      return { icon: FilePenLine, wellClass: wellBase, priorityTextClass, priorityLabel };
    case 'team-invite':
      return { icon: UserPlus, wellClass: wellBase, priorityTextClass, priorityLabel };
    case 'enquiry':
    default:
      return { icon: Inbox, wellClass: wellBase, priorityTextClass, priorityLabel };
  }
}

export const CrmAlertsCenter: React.FC = () => {
  const {
    user,
    isAdmin,
    enquiries,
    siteVisits,
    leads,
    properties,
    adminInvites,
    navigate,
    refreshAdminData,
    updateEnquiryStatus,
    updateSiteVisitStatus,
    showToast,
  } = useApp();

  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<CrmAlertFilterTab>('all');
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [ringKey, setRingKey] = useState(0);

  const storageKey = useMemo(() => getAlertStorageKey(user?.uid), [user?.uid]);
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set(loadAlertPrefs(storageKey).readIds));
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(
    () => new Set(loadAlertPrefs(storageKey).dismissedIds)
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const prevUnreadRef = useRef<number | null>(null);

  // Sync persisted read/dismissed state when account changes
  useEffect(() => {
    const loaded = loadAlertPrefs(storageKey);
    setReadIds(new Set(loaded.readIds));
    setDismissedIds(new Set(loaded.dismissedIds));
  }, [storageKey]);

  const persistPrefs = (nextRead: Set<string>, nextDismissed: Set<string>) => {
    saveAlertPrefs(storageKey, {
      readIds: Array.from(nextRead),
      dismissedIds: Array.from(nextDismissed),
    });
  };

  const alerts = useMemo(() => {
    if (!isAdmin) return [];
    return buildCrmAlerts({
      enquiries,
      siteVisits,
      leads,
      properties,
      adminInvites,
    });
  }, [isAdmin, enquiries, siteVisits, leads, properties, adminInvites]);

  const { totalUnread, urgentUnread, totalVisible } = useMemo(
    () => countUnreadAlerts(alerts, readIds, dismissedIds),
    [alerts, readIds, dismissedIds]
  );

  const tabCounts = useMemo(
    () => getAlertTabCounts(alerts, readIds, dismissedIds),
    [alerts, readIds, dismissedIds]
  );

  const filteredAlerts = useMemo(
    () => filterCrmAlerts(alerts, activeTab, query, readIds, dismissedIds),
    [alerts, activeTab, query, readIds, dismissedIds]
  );

  const dismissedCount = useMemo(
    () => alerts.filter((a) => dismissedIds.has(a.id)).length,
    [alerts, dismissedIds]
  );

  // One-shot subtle bell chime animation when unread count genuinely increases
  useEffect(() => {
    if (prevUnreadRef.current !== null && totalUnread > prevUnreadRef.current) {
      setRingKey((k) => k + 1);
    }
    prevUnreadRef.current = totalUnread;
  }, [totalUnread]);

  // Outside click & Escape handling
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const markRead = (id: string) => {
    if (readIds.has(id)) return;
    const next = new Set(readIds);
    next.add(id);
    setReadIds(next);
    persistPrefs(next, dismissedIds);
  };

  const markAllRead = () => {
    const next = new Set(readIds);
    for (const a of alerts) {
      if (!dismissedIds.has(a.id)) next.add(a.id);
    }
    setReadIds(next);
    persistPrefs(next, dismissedIds);
    showToast('All CRM alerts marked as read.');
  };

  const dismissAlert = (id: string) => {
    const nextDismissed = new Set(dismissedIds);
    nextDismissed.add(id);
    const nextRead = new Set(readIds);
    nextRead.add(id);
    setDismissedIds(nextDismissed);
    setReadIds(nextRead);
    persistPrefs(nextRead, nextDismissed);
  };

  const restoreDismissed = () => {
    const nextDismissed = new Set<string>();
    setDismissedIds(nextDismissed);
    persistPrefs(readIds, nextDismissed);
    showToast('Dismissed alerts restored.');
  };

  const handleOpenAlert = (alert: CrmAlert) => {
    markRead(alert.id);
    setOpen(false);
    navigate(alert.route);
  };

  const handleQuickAction = async (e: React.MouseEvent, alert: CrmAlert) => {
    e.stopPropagation();
    if (!alert.quickAction) return;
    setBusyId(alert.id);
    try {
      if (alert.quickAction.kind === 'mark-enquiry-contacted') {
        await updateEnquiryStatus(alert.quickAction.targetId, 'Contacted');
      } else if (alert.quickAction.kind === 'confirm-visit') {
        await updateSiteVisitStatus(alert.quickAction.targetId, 'Confirmed');
      }
      markRead(alert.id);
    } catch {
      showToast('Unable to update record right now. Please try again.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRefresh = async () => {
    if (!isAdmin || refreshing) return;
    setRefreshing(true);
    try {
      await refreshAdminData();
      setLastSyncedAt(new Date());
      showToast('Alerts synced with live records.');
    } catch {
      showToast('Unable to refresh alerts right now.', 'error');
    } finally {
      setRefreshing(false);
    }
  };

  const formattedSync = lastSyncedAt
    ? `Synced ${lastSyncedAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`
    : 'Live CRM feed';

  const badgeLabel = totalUnread > 99 ? '99+' : String(totalUnread);

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={
          totalUnread > 0 ? `Open Alert Center (${totalUnread} unread)` : 'Open Alert Center'
        }
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`w-9 h-9 rounded-[4px] border flex items-center justify-center relative transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#B99A68] ${
          open
            ? 'bg-[#171717] border-[#171717] text-[#D4BE98]'
            : 'bg-white border-[#E8E3DA] text-[#222222] hover:border-[#B99A68] hover:bg-[#FAF8F4]'
        }`}
      >
        <motion.span
          key={ringKey}
          initial={ringKey > 0 ? { rotate: 0 } : false}
          animate={ringKey > 0 ? { rotate: [0, -14, 12, -8, 6, 0] } : { rotate: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="flex items-center justify-center"
        >
          <Bell className="w-[17px] h-[17px]" aria-hidden="true" />
        </motion.span>

        {totalUnread > 0 && (
          <span
            className={`absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-[4px] text-[10px] font-semibold flex items-center justify-center tabular-nums leading-none shadow-xs ${
              urgentUnread > 0 ? 'bg-[#A62626] text-white' : 'bg-[#171717] text-[#D4BE98]'
            }`}
          >
            {badgeLabel}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <>
            {/* Mobile Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-40 bg-black/30 sm:hidden"
              aria-hidden="true"
            />

            <motion.div
              role="dialog"
              aria-label="CRM Alert Center"
              initial={{ opacity: 0, y: -6, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.985 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-x-3 top-[72px] sm:absolute sm:inset-x-auto sm:top-[calc(100%+22px)] sm:right-0 z-50 sm:w-[440px] max-w-[calc(100vw-24px)] bg-white border border-[#E8E3DA] rounded-[6px] shadow-[0_24px_56px_-24px_rgba(23,23,23,0.28)] overflow-hidden flex flex-col"
            >
              {/* Top Champagne-Gold Hairline */}
              <span
                className="h-[2px] w-full bg-gradient-to-r from-[#B99A68] via-[#DAC69E] to-[#B99A68] shrink-0"
                aria-hidden="true"
              />

              {/* Header */}
              <div className="px-5 py-4 border-b border-[#EFECE6] flex items-start justify-between gap-3 bg-[#FAF8F4]">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-xl font-medium text-[#171717] leading-none">
                      Alert Center
                    </h2>
                    {urgentUnread > 0 && (
                      <span className="text-[10px] font-mono font-semibold text-[#9B2222] tabular-nums">
                        {urgentUnread} urgent
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#77736D] mt-1.5 tabular-nums">
                    {!isAdmin
                      ? 'Sign in with an authorized broker account to view alerts.'
                      : totalUnread > 0
                        ? `${totalUnread} unread · ${totalVisible} active`
                        : totalVisible > 0
                          ? `All read · ${totalVisible} active`
                          : 'No pending alerts right now'}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {isAdmin && (
                    <>
                      <button
                        type="button"
                        onClick={markAllRead}
                        disabled={totalUnread === 0}
                        title="Mark all as read"
                        aria-label="Mark all as read"
                        className="w-8 h-8 rounded-[4px] border border-transparent hover:border-[#E8E3DA] hover:bg-white text-[#57534E] hover:text-[#171717] disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <CheckCheck className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRefresh()}
                        disabled={refreshing}
                        title="Refresh alerts"
                        aria-label="Refresh alerts"
                        className="w-8 h-8 rounded-[4px] border border-transparent hover:border-[#E8E3DA] hover:bg-white text-[#57534E] hover:text-[#171717] disabled:opacity-50 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close Alert Center"
                    className="w-8 h-8 rounded-[4px] border border-transparent hover:border-[#E8E3DA] hover:bg-white text-[#57534E] hover:text-[#171717] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {isAdmin && (
                <>
                  {/* Category Filter Tabs */}
                  <div className="px-3 pt-2.5 pb-2 border-b border-[#EFECE6] flex items-center gap-1 overflow-x-auto bg-white">
                    {TABS.map((tab) => {
                      const active = activeTab === tab.id;
                      const count = tabCounts[tab.id];
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveTab(tab.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[4px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#171717] text-white'
                              : 'text-[#6B665F] hover:text-[#171717] hover:bg-[#FAF8F4]'
                          }`}
                        >
                          <span>{tab.label}</span>
                          {count > 0 && (
                            <span
                              className={`text-[10px] font-mono tabular-nums ${
                                active ? 'text-[#D4BE98]' : 'text-[#969087]'
                              }`}
                            >
                              {count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Quick Filter Search */}
                  {totalVisible > 2 && (
                    <div className="px-4 py-2.5 border-b border-[#EFECE6] bg-white">
                      <div className="relative">
                        <Search
                          className="w-3.5 h-3.5 text-[#8E8880] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          type="search"
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                          placeholder="Filter by client, locality, or code..."
                          className="w-full h-8 pl-8 pr-7 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] text-xs text-[#171717] placeholder:text-[#969087] focus:outline-none focus:bg-white focus:border-[#B99A68] transition-colors"
                        />
                        {query && (
                          <button
                            type="button"
                            onClick={() => setQuery('')}
                            aria-label="Clear alert filter"
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8E8880] hover:text-[#171717] cursor-pointer"
                          >
                            <X className="w-3 h-3" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* Scrollable Alert List */}
              <div
                data-lenis-prevent
                className="max-h-[55vh] sm:max-h-[410px] overflow-y-auto divide-y divide-[#EFECE6] bg-white"
              >
                {!isAdmin ? (
                  <div className="px-6 py-12 text-center flex flex-col items-center gap-2.5">
                    <span className="w-11 h-11 rounded-[6px] bg-[#FAF8F4] border border-[#E8E3DA] flex items-center justify-center">
                      <ShieldAlert className="w-5 h-5 text-[#967641]" aria-hidden="true" />
                    </span>
                    <p className="font-display text-lg text-[#171717]">Restricted Console Feed</p>
                    <p className="text-xs text-[#77736D] max-w-xs">
                      New enquiries, visit confirmations, and offer alerts appear once your broker session is verified.
                    </p>
                  </div>
                ) : filteredAlerts.length === 0 ? (
                  <div className="px-6 py-12 text-center flex flex-col items-center gap-3">
                    <span className="w-11 h-11 rounded-[6px] bg-[#FAF8F4] border border-[#E8E3DA] flex items-center justify-center">
                      <CheckCircle2 className="w-5 h-5 text-[#1A593D]" aria-hidden="true" />
                    </span>
                    <div className="space-y-1">
                      <p className="font-display text-lg text-[#171717]">
                        {query || activeTab !== 'all' ? 'No matching alerts' : 'All caught up'}
                      </p>
                      <p className="text-xs text-[#77736D] max-w-xs">
                        {query || activeTab !== 'all'
                          ? 'Try switching tabs or clearing your filter query.'
                          : 'No new enquiries, pending visits, or due follow-ups need attention.'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      {(query || activeTab !== 'all') && (
                        <button
                          type="button"
                          onClick={() => {
                            setQuery('');
                            setActiveTab('all');
                          }}
                          className="px-3 py-1.5 rounded-[4px] border border-[#E8E3DA] text-[11px] font-medium text-[#171717] hover:border-[#171717] transition-colors cursor-pointer"
                        >
                          Show all alerts
                        </button>
                      )}
                      {dismissedCount > 0 && (
                        <button
                          type="button"
                          onClick={restoreDismissed}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[4px] border border-[#E8E3DA] text-[11px] font-medium text-[#755928] hover:border-[#B99A68] transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                          Restore dismissed ({dismissedCount})
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  filteredAlerts.map((alert) => {
                    const isUnread = !readIds.has(alert.id);
                    const visual = getAlertVisual(alert);
                    const Icon = visual.icon;
                    const isBusy = busyId === alert.id;

                    return (
                      <div
                        key={alert.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleOpenAlert(alert)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleOpenAlert(alert);
                          }
                        }}
                        className={`group px-4 py-3.5 flex items-start gap-3 transition-colors cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#B99A68] ${
                          isUnread
                            ? 'bg-[#FAF8F4]/75 hover:bg-[#F4EFE5]'
                            : 'bg-white hover:bg-[#FAF8F4]'
                        }`}
                      >
                        <span
                          className={`w-9 h-9 rounded-[4px] border flex items-center justify-center shrink-0 mt-0.5 ${visual.wellClass}`}
                        >
                          <Icon className="w-4 h-4" aria-hidden="true" />
                        </span>

                        <div className="min-w-0 flex-1 flex flex-col gap-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[11px] text-[#77736D] flex items-center gap-1.5 min-w-0 truncate">
                              {isUnread && (
                                <span
                                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                    alert.priority === 'urgent' ? 'bg-[#A62626]' : 'bg-[#B99A68]'
                                  }`}
                                  aria-label="Unread"
                                />
                              )}
                              <span className={visual.priorityTextClass}>
                                {visual.priorityLabel}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{alert.metaLabel}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-[10px] shrink-0 tabular-nums">
                                {alert.timeLabel}
                              </span>
                            </p>

                            <div className="flex items-center gap-0.5 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                              {isUnread && (
                                <button
                                  type="button"
                                  title="Mark as read"
                                  aria-label={`Mark "${alert.title}" as read`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    markRead(alert.id);
                                  }}
                                  className="w-6 h-6 rounded-[3px] hover:bg-white border border-transparent hover:border-[#E8E3DA] text-[#6B665F] hover:text-[#171717] flex items-center justify-center cursor-pointer"
                                >
                                  <Check className="w-3 h-3" aria-hidden="true" />
                                </button>
                              )}
                              <button
                                type="button"
                                title="Dismiss alert"
                                aria-label={`Dismiss "${alert.title}"`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  dismissAlert(alert.id);
                                }}
                                className="w-6 h-6 rounded-[3px] hover:bg-white border border-transparent hover:border-[#E8E3DA] text-[#6B665F] hover:text-[#9B2222] flex items-center justify-center cursor-pointer"
                              >
                                <X className="w-3 h-3" aria-hidden="true" />
                              </button>
                            </div>
                          </div>

                          <p className="text-[13px] font-semibold text-[#171717] leading-snug truncate">
                            {alert.title}
                          </p>
                          <p className="text-xs text-[#6B665F] leading-snug line-clamp-1">
                            {alert.summary}
                          </p>

                          <div className="flex items-center justify-between gap-2 pt-1.5">
                            {alert.quickAction ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={(e) => void handleQuickAction(e, alert)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[#171717] text-white text-[11px] font-medium hover:bg-[#B99A68] hover:text-[#171717] transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer"
                              >
                                {isBusy ? (
                                  <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                                ) : alert.quickAction.kind === 'confirm-visit' ? (
                                  <CalendarCheck className="w-3 h-3" aria-hidden="true" />
                                ) : (
                                  <Check className="w-3 h-3" aria-hidden="true" />
                                )}
                                {alert.quickAction.label}
                              </button>
                            ) : (
                              <span />
                            )}

                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#755928] group-hover:text-[#171717] transition-colors whitespace-nowrap">
                              Open
                              <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Footer */}
              {isAdmin && (
                <div className="px-4 py-3 border-t border-[#EFECE6] bg-[#FAF8F4] flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      navigate('/admin/enquiries');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#171717] hover:text-[#967641] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Open Enquiries Inbox
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>

                  {dismissedCount > 0 ? (
                    <button
                      type="button"
                      onClick={restoreDismissed}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#755928] hover:text-[#171717] transition-colors whitespace-nowrap cursor-pointer tabular-nums"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      Restore ({dismissedCount})
                    </button>
                  ) : (
                    <span className="text-[11px] font-mono text-[#77736D] tabular-nums whitespace-nowrap">
                      {formattedSync}
                    </span>
                  )}
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};
