import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  type AppUser,
  checkSupabaseConnection,
  getSupabaseClient,
  handleSupabaseError,
  isSupabaseConfigured,
  supabase,
  toAppUser,
} from '../lib/supabase';
import {
  SUPABASE_TABLES,
  type DbRow,
  mapAdminFromDb,
  mapAdminInviteFromDb,
  mapAdminInviteToDb,
  mapAgentFromDb,
  mapAgentToDb,
  mapEnquiryFromDb,
  mapEnquiryToDb,
  mapLeadFromDb,
  mapLeadToDb,
  mapPropertyFromDb,
  mapPropertyToDb,
  mapSettingsFromDb,
  mapSettingsToDb,
  mapSiteVisitFromDb,
  mapSiteVisitToDb,
  mapTestimonialFromDb,
  mapTestimonialToDb,
} from '../lib/supabaseMappers';
import { applyBrandCssVariables, getInitials, safeId } from '../lib/utils';
import {
  DEFAULT_SITE_SETTINGS,
  INITIAL_AGENTS,
  INITIAL_ENQUIRIES,
  INITIAL_LEADS,
  INITIAL_PROPERTIES,
  INITIAL_TESTIMONIALS,
  INITIAL_VISITS,
} from '../data/seedData';
import { hydratePropertyMedia, isLegacyStitchUrl } from '../lib/propertyMediaCatalog';
import { getEnquiryConfirmationMessage } from '../lib/enquiryHelpers';
import {
  MAX_NEXT_FOLLOWUP_LENGTH,
  MAX_NOTES_LENGTH,
  appendStageLogNote,
  canTransitionEnquiryStatus,
  canTransitionLeadStage,
  canTransitionVisitStatus,
  findMatchingEnquiry,
  findMatchingLead,
  findMatchingProperty,
  getPropertyStatusForConvertedLead,
  normalizeLeadPurpose,
} from '../lib/pipelineCycle';
import type {
  AdminAccessRole,
  AdminInviteRecord,
  AdminInviteStatus,
  AdminUserRecord,
  AgentRecord,
  AgentRole,
  EnquiryRecord,
  EnquirySource,
  EnquiryStatus,
  LeadRecord,
  LeadStage,
  ListingStatus,
  PropertyRecord,
  SiteSettings,
  SiteVisitRecord,
  TestimonialRecord,
  TestimonialStatus,
  VisitStatus,
} from '../types';

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'success' | 'info' | 'error';
}

interface AppContextValue {
  route: string;
  navigate: (path: string) => void;
  user: AppUser | null;
  authReady: boolean;
  isAdmin: boolean;
  adminRole: AdminAccessRole | null;
  checkingAdmin: boolean;
  lastInviteStatus: AdminInviteStatus | 'None';
  isPasswordRecovery: boolean;
  signInWithEmail: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; isAdmin?: boolean; needsConfirmation?: boolean; error?: string }>;
  signUpWithEmail: (
    email: string,
    password: string,
    fullName?: string,
    redirectHash?: string
  ) => Promise<{ ok: boolean; needsConfirmation?: boolean; error?: string }>;
  sendPasswordResetEmail: (email: string) => Promise<{ ok: boolean; error?: string }>;
  updatePassword: (newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  resendConfirmationEmail: (
    email: string,
    redirectHash?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  recheckAdminAccess: () => Promise<boolean>;
  signOut: (redirectTo?: string) => Promise<void>;

  properties: PropertyRecord[];
  publishedProperties: PropertyRecord[];
  testimonials: TestimonialRecord[];
  publishedTestimonials: TestimonialRecord[];
  enquiries: EnquiryRecord[];
  leads: LeadRecord[];
  siteVisits: SiteVisitRecord[];
  agents: AgentRecord[];
  adminUsers: AdminUserRecord[];
  adminInvites: AdminInviteRecord[];
  pendingInvite: AdminInviteRecord | null;
  settings: SiteSettings;
  dataSource: 'seed' | 'supabase';
  adminLoading: boolean;
  hasDatabaseSeeded: boolean;

  favorites: string[];
  toggleFavorite: (id: string) => void;

  toast: ToastMessage | null;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: () => void;

  refreshAdminData: () => Promise<void>;
  refreshPublicData: () => Promise<void>;
  seedStarterData: () => Promise<void>;

  submitEnquiry: (payload: {
    name: string;
    phone: string;
    email?: string;
    propertyId?: string;
    propertyTitle: string;
    propertyCode?: string;
    locality: string;
    budget?: string;
    purpose: string;
    source: EnquirySource;
    message?: string;
  }) => Promise<string>;

  saveProperty: (
    payload: Omit<PropertyRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<string>;
  updatePropertyStatus: (id: string, status: ListingStatus) => Promise<void>;
  deleteProperty: (id: string) => Promise<void>;
  bulkUpdateProperties: (ids: string[], status: ListingStatus) => Promise<void>;
  bulkDeleteProperties: (ids: string[]) => Promise<void>;

  createLead: (
    payload: Omit<LeadRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  updateLead: (id: string, updates: Partial<LeadRecord>) => Promise<void>;
  updateLeadStage: (id: string, stage: LeadStage) => Promise<void>;
  transitionLeadStageWithSync: (
    id: string,
    toStage: LeadStage,
    options?: { reason?: string; syncPropertyStatus?: boolean; propertyId?: string }
  ) => Promise<boolean>;
  promoteEnquiryToLead: (enquiryId: string) => Promise<LeadRecord | null>;
  scheduleVisitWithSync: (
    payload: Omit<SiteVisitRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
    options?: { enquiryId?: string; leadId?: string }
  ) => Promise<void>;
  completeVisitWithSync: (visitId: string, advanceLeadToNegotiation?: boolean) => Promise<void>;
  approveBrokerAccessRequest: (
    enquiryId: string,
    role?: AgentRole,
    accessRole?: AdminAccessRole
  ) => Promise<AdminInviteRecord | null>;
  declineBrokerAccessRequest: (enquiryId: string) => Promise<void>;

  updateEnquiryStatus: (id: string, status: EnquiryStatus) => Promise<void>;
  createSiteVisit: (
    payload: Omit<SiteVisitRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  updateSiteVisitStatus: (id: string, status: VisitStatus) => Promise<void>;

  createAgent: (
    payload: Omit<AgentRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
  ) => Promise<string>;
  updateAgent: (id: string, updates: Partial<AgentRecord>) => Promise<void>;

  createBrokerInvite: (payload: {
    name: string;
    email: string;
    role: AgentRole;
    accessRole: AdminAccessRole;
    agentId?: string;
  }) => Promise<AdminInviteRecord>;
  regenerateInviteCode: (email: string) => Promise<string>;
  revokeBrokerInvite: (email: string) => Promise<void>;
  revokeAdminAccess: (targetUid: string, email?: string) => Promise<void>;
  acceptBrokerInvite: (code: string) => Promise<boolean>;

  createTestimonial: (
    payload: Omit<TestimonialRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  updateTestimonial: (
    id: string,
    updates: Partial<Omit<TestimonialRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>>
  ) => Promise<void>;
  updateTestimonialStatus: (id: string, status: TestimonialStatus) => Promise<void>;
  deleteTestimonial: (id: string) => Promise<void>;

  saveSettings: (updates: SiteSettings) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const FAVORITES_KEY = 'aurelia_estates_favorites_v1';

function readHashRoute(): string {
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw) return '/';
  return raw.startsWith('/') ? raw : `/${raw}`;
}

function generateInviteCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  if (window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 6; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `AUR-${suffix}`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<string>(() => readHashRoute());
  const [user, setUser] = useState<AppUser | null>(null);
  const userRef = useRef<AppUser | null>(null);
  userRef.current = user;

  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminRole, setAdminRole] = useState<AdminAccessRole | null>(null);
  const [checkingAdmin, setCheckingAdmin] = useState(false);
  const [lastInviteStatus, setLastInviteStatus] = useState<AdminInviteStatus | 'None'>('None');
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);

  const [properties, setProperties] = useState<PropertyRecord[]>(INITIAL_PROPERTIES);
  const [testimonials, setTestimonials] = useState<TestimonialRecord[]>(INITIAL_TESTIMONIALS);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>(INITIAL_ENQUIRIES);
  const [leads, setLeads] = useState<LeadRecord[]>(INITIAL_LEADS);
  const [siteVisits, setSiteVisits] = useState<SiteVisitRecord[]>(INITIAL_VISITS);
  const [agents, setAgents] = useState<AgentRecord[]>(INITIAL_AGENTS);
  const [adminUsers, setAdminUsers] = useState<AdminUserRecord[]>([]);
  const [adminInvites, setAdminInvites] = useState<AdminInviteRecord[]>([]);
  const [pendingInvite, setPendingInvite] = useState<AdminInviteRecord | null>(null);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [dataSource, setDataSource] = useState<'seed' | 'supabase'>('seed');
  const [adminLoading, setAdminLoading] = useState(false);
  const [hasDatabaseSeeded, setHasDatabaseSeeded] = useState(false);

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(FAVORITES_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = safeId('toast');
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3600);
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const navigate = useCallback((path: string) => {
    const normalized = path.startsWith('/') ? path : `/${path}`;
    window.location.hash = `#${normalized}`;
    setRoute(normalized);
  }, []);

  useEffect(() => {
    const onHash = () => setRoute(readHashRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    applyBrandCssVariables(settings);
    if (settings.metaTitle) {
      document.title = settings.metaTitle;
      const ogTitle = document.querySelector('meta[property="og:title"]');
      if (ogTitle) ogTitle.setAttribute('content', settings.metaTitle);
    }
    if (settings.metaDescription) {
      const desc = document.querySelector('meta[name="description"]');
      if (desc) desc.setAttribute('content', settings.metaDescription);
      const ogDesc = document.querySelector('meta[property="og:description"]');
      if (ogDesc) ogDesc.setAttribute('content', settings.metaDescription);
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      // ignore storage errors
    }
  }, [favorites]);

  const toggleFavorite = useCallback(
    (id: string) => {
      setFavorites((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((x) => x !== id) : [...prev, id];
        showToast(exists ? 'Removed from saved homes.' : 'Saved to your shortlist.', 'info');
        return next;
      });
    },
    [showToast]
  );

  // Quiet startup connectivity check
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    void checkSupabaseConnection().then((res) => {
      if (!res.ok && res.message) {
        console.warn('Supabase connection check:', res.message);
      }
    });
  }, []);

  // Load public catalog & settings from Supabase (graceful fallback to starter catalog if schema not yet applied)
  const refreshPublicData = useCallback(async () => {
    if (!supabase) return;
    try {
      const [settingsRes, propsRes, testRes] = await Promise.all([
        supabase.from(SUPABASE_TABLES.siteSettings).select('*').eq('id', 'brand').maybeSingle(),
        supabase
          .from(SUPABASE_TABLES.properties)
          .select('*')
          .eq('status', 'Published')
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from(SUPABASE_TABLES.testimonials)
          .select('*')
          .eq('status', 'Published')
          .order('created_at', { ascending: false })
          .limit(20),
      ]);

      if (settingsRes.data) {
        const data = mapSettingsFromDb(settingsRes.data as DbRow);
        setSettings((prev) => ({
          ...prev,
          ...data,
          heroBackgroundUrl: isLegacyStitchUrl(data.heroBackgroundUrl)
            ? prev.heroBackgroundUrl
            : data.heroBackgroundUrl || prev.heroBackgroundUrl,
          sectionsEnabled: {
            ...prev.sectionsEnabled,
            ...(data.sectionsEnabled || {}),
          },
          routingRules: {
            ...prev.routingRules,
            ...(data.routingRules || {}),
          },
        }));
      }

      if (propsRes.data && propsRes.data.length > 0) {
        const list = propsRes.data.map((row) => hydratePropertyMedia(mapPropertyFromDb(row as DbRow)));
        setProperties(list);
        setDataSource('supabase');
        setHasDatabaseSeeded(true);
      }

      const isDbSeeded = Boolean(
        settingsRes.data || (propsRes.data && propsRes.data.length > 0)
      );
      if (!testRes.error && testRes.data && (testRes.data.length > 0 || isDbSeeded)) {
        setTestimonials(testRes.data.map((row) => mapTestimonialFromDb(row as DbRow)));
      }
    } catch (error) {
      console.warn('Public Supabase fetch fallback active:', error);
    }
  }, []);

  useEffect(() => {
    void refreshPublicData();
  }, [refreshPublicData]);

  // Unified admin RBAC resolver
  const resolveAdminAccessForUser = useCallback(async (targetUser: AppUser | null): Promise<boolean> => {
    if (!targetUser || !supabase) {
      setIsAdmin(false);
      setAdminRole(null);
      setPendingInvite(null);
      setLastInviteStatus('None');
      return false;
    }

    setCheckingAdmin(true);
    try {
      const isBootstrapped =
        targetUser.emailVerified &&
        targetUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

      if (isBootstrapped) {
        setIsAdmin(true);
        setAdminRole('Principal Broker');
        setPendingInvite(null);
        setLastInviteStatus('None');
        return true;
      }

      const { data: adminRow } = await supabase
        .from(SUPABASE_TABLES.admins)
        .select('uid, email, role, added_by, created_at')
        .eq('uid', targetUser.uid)
        .maybeSingle();

      if (adminRow) {
        const mapped = mapAdminFromDb(adminRow as DbRow);
        setIsAdmin(true);
        setAdminRole(mapped.role === 'Principal Broker' ? 'Principal Broker' : 'Admin');
        setPendingInvite(null);
        setLastInviteStatus('Accepted');
        return true;
      }

      setIsAdmin(false);
      setAdminRole(null);

      if (targetUser.emailVerified && targetUser.email) {
        // Use RPC so non-admins never read public.admin_invites directly or see invite_code
        const { data: inviteRows } = await supabase.rpc('get_my_invite_status');
        const inviteRow = Array.isArray(inviteRows) ? inviteRows[0] : inviteRows;

        if (inviteRow) {
          const inviteData = mapAdminInviteFromDb({ ...(inviteRow as DbRow), invite_code: '' });
          setLastInviteStatus(inviteData.status);
          setPendingInvite(inviteData.status === 'Pending' ? inviteData : null);
        } else {
          setLastInviteStatus('None');
          setPendingInvite(null);
        }
      } else {
        setLastInviteStatus('None');
        setPendingInvite(null);
      }
      return false;
    } catch {
      setIsAdmin(false);
      setAdminRole(null);
      setPendingInvite(null);
      setLastInviteStatus('None');
      return false;
    } finally {
      setCheckingAdmin(false);
    }
  }, []);

  // Auth listener & initial session hydration
  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }
    let active = true;

    void supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      const appUser = toAppUser(data.session?.user ?? null);
      setUser(appUser);
      await resolveAdminAccessForUser(appUser);
      if (active) setAuthReady(true);
    });

    const { data: authSub } = supabase.auth.onAuthStateChange((event, session) => {
      const appUser = toAppUser(session?.user ?? null);
      setUser(appUser);
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
        navigate('/reset-password');
      }
      void resolveAdminAccessForUser(appUser).finally(() => {
        if (active) setAuthReady(true);
      });
    });

    return () => {
      active = false;
      authSub.subscription.unsubscribe();
    };
  }, [navigate, resolveAdminAccessForUser]);

  const refreshAdminData = useCallback(async () => {
    if (!supabase || !userRef.current || !isAdmin) return;
    setAdminLoading(true);
    try {
      const [
        propsRes,
        enqRes,
        leadsRes,
        visitsRes,
        agentsRes,
        testRes,
        settingsRes,
        adminsRes,
        invitesRes,
      ] = await Promise.all([
        supabase.from(SUPABASE_TABLES.properties).select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from(SUPABASE_TABLES.enquiries).select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from(SUPABASE_TABLES.leads).select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from(SUPABASE_TABLES.siteVisits).select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from(SUPABASE_TABLES.agents).select('*').order('created_at', { ascending: false }).limit(50),
        supabase.from(SUPABASE_TABLES.testimonials).select('*').order('created_at', { ascending: false }).limit(50),
        supabase.from(SUPABASE_TABLES.siteSettings).select('*').eq('id', 'brand').maybeSingle(),
        supabase.from(SUPABASE_TABLES.admins).select('*').order('created_at', { ascending: false }).limit(50),
        supabase.from(SUPABASE_TABLES.adminInvites).select('*').order('created_at', { ascending: false }).limit(50),
      ]);

      const firstError =
        propsRes.error ||
        enqRes.error ||
        leadsRes.error ||
        visitsRes.error ||
        agentsRes.error ||
        testRes.error ||
        settingsRes.error ||
        adminsRes.error ||
        invitesRes.error;
      if (firstError) throw firstError;

      setAdminUsers((adminsRes.data || []).map((r) => mapAdminFromDb(r as DbRow)));
      setAdminInvites((invitesRes.data || []).map((r) => mapAdminInviteFromDb(r as DbRow)));

      const propsData = propsRes.data || [];
      const enqData = enqRes.data || [];
      const leadsData = leadsRes.data || [];
      const visitsData = visitsRes.data || [];
      const agentsData = agentsRes.data || [];
      const testData = testRes.data || [];
      const settingsData = settingsRes.data;

      const coreSeeded =
        propsData.length > 0 && agentsData.length > 0 && leadsData.length > 0 && Boolean(settingsData);
      const anySeeded =
        propsData.length > 0 ||
        enqData.length > 0 ||
        leadsData.length > 0 ||
        visitsData.length > 0 ||
        agentsData.length > 0 ||
        testData.length > 0 ||
        Boolean(settingsData);

      setHasDatabaseSeeded(coreSeeded);

      if (anySeeded) {
        setDataSource('supabase');
        setProperties(propsData.map((r) => hydratePropertyMedia(mapPropertyFromDb(r as DbRow))));
        setEnquiries(enqData.map((r) => mapEnquiryFromDb(r as DbRow)));
        setLeads(leadsData.map((r) => mapLeadFromDb(r as DbRow)));
        setSiteVisits(visitsData.map((r) => mapSiteVisitFromDb(r as DbRow)));
        setAgents(agentsData.map((r) => mapAgentFromDb(r as DbRow)));
        setTestimonials(testData.map((r) => mapTestimonialFromDb(r as DbRow)));
        if (settingsData) {
          const data = mapSettingsFromDb(settingsData as DbRow);
          setSettings((prev) => ({
            ...prev,
            ...data,
            heroBackgroundUrl: isLegacyStitchUrl(data.heroBackgroundUrl)
              ? prev.heroBackgroundUrl
              : data.heroBackgroundUrl || prev.heroBackgroundUrl,
            sectionsEnabled: { ...prev.sectionsEnabled, ...(data.sectionsEnabled || {}) },
            routingRules: { ...prev.routingRules, ...(data.routingRules || {}) },
          }));
        }
      }
    } catch (error) {
      handleSupabaseError(error, 'list', 'admin_dashboard');
    } finally {
      setAdminLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (authReady && user && isAdmin) {
      void refreshAdminData().catch(() => {
        showToast('Unable to load live admin data. Please check Supabase schema and RLS.', 'error');
      });
    }
  }, [authReady, user, isAdmin, refreshAdminData, showToast]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password) {
        return { ok: false, error: 'Enter both your email address and password.' };
      }
      try {
        const client = getSupabaseClient();
        const { data, error } = await client.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) {
          const msg = error.message || 'Unable to sign in.';
          const needsConfirmation = /email not confirmed|confirm your email/i.test(msg);
          return {
            ok: false,
            needsConfirmation,
            error: needsConfirmation
              ? 'Please verify your email address using the confirmation link sent to your inbox before signing in.'
              : /invalid login credentials/i.test(msg)
              ? 'Incorrect email or password. Please try again or reset your password.'
              : msg,
          };
        }
        const appUser = toAppUser(data.user ?? data.session?.user ?? null);
        setUser(appUser);
        userRef.current = appUser;
        const granted = await resolveAdminAccessForUser(appUser);
        showToast(granted ? 'Signed in to Agency CRM.' : 'Welcome back.');
        return { ok: true, isAdmin: granted };
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unable to sign in.';
        return { ok: false, error: msg };
      }
    },
    [resolveAdminAccessForUser, showToast]
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string, fullName?: string, redirectHash = '#/login') => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail) {
        return { ok: false, error: 'Please enter a valid email address.' };
      }
      if (password.length < 8) {
        return { ok: false, error: 'Password must be at least 8 characters long.' };
      }
      try {
        const client = getSupabaseClient();
        const emailRedirectTo = `${window.location.origin}/${redirectHash}`;
        const { data, error } = await client.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo,
            data: fullName?.trim() ? { full_name: fullName.trim() } : undefined,
          },
        });
        if (error) {
          return { ok: false, error: error.message || 'Could not create account.' };
        }
        if (data.session) {
          const appUser = toAppUser(data.session.user);
          setUser(appUser);
          userRef.current = appUser;
          await resolveAdminAccessForUser(appUser);
          showToast('Account created and signed in.');
          return { ok: true, needsConfirmation: false };
        }
        showToast('Verification link sent to your email inbox.', 'info');
        return { ok: true, needsConfirmation: true };
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Could not create account.';
        return { ok: false, error: msg };
      }
    },
    [resolveAdminAccessForUser, showToast]
  );

  const sendPasswordResetEmail = useCallback(
    async (email: string) => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail) {
        return { ok: false, error: 'Please enter your email address.' };
      }
      try {
        const client = getSupabaseClient();
        const redirectTo = `${window.location.origin}/#/reset-password`;
        const { error } = await client.auth.resetPasswordForEmail(cleanEmail, { redirectTo });
        if (error) {
          return { ok: false, error: error.message || 'Could not send reset email.' };
        }
        showToast('Password reset link sent if an account exists for this email.', 'info');
        return { ok: true };
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Could not send reset email.';
        return { ok: false, error: msg };
      }
    },
    [showToast]
  );

  const updatePassword = useCallback(
    async (newPassword: string) => {
      if (newPassword.length < 8) {
        return { ok: false, error: 'Password must be at least 8 characters long.' };
      }
      try {
        const client = getSupabaseClient();
        const { error } = await client.auth.updateUser({ password: newPassword });
        if (error) {
          return { ok: false, error: error.message || 'Could not update password.' };
        }
        setIsPasswordRecovery(false);
        showToast('Password updated successfully.');
        return { ok: true };
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Could not update password.';
        return { ok: false, error: msg };
      }
    },
    [showToast]
  );

  const resendConfirmationEmail = useCallback(
    async (email: string, redirectHash = '#/login') => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail) {
        return { ok: false, error: 'Please enter your email address.' };
      }
      try {
        const client = getSupabaseClient();
        const { error } = await client.auth.resend({
          type: 'signup',
          email: cleanEmail,
          options: { emailRedirectTo: `${window.location.origin}/${redirectHash}` },
        });
        if (error) {
          return { ok: false, error: error.message || 'Could not resend verification email.' };
        }
        showToast('Confirmation email sent. Check your inbox and spam folder.', 'info');
        return { ok: true };
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Could not resend verification email.';
        return { ok: false, error: msg };
      }
    },
    [showToast]
  );

  const recheckAdminAccess = useCallback(async () => {
    const current = userRef.current;
    if (!current) {
      showToast('Sign in with your email and password first to check access.', 'info');
      return false;
    }
    const granted = await resolveAdminAccessForUser(current);
    if (granted) {
      showToast('Console access verified! Redirecting...');
    } else {
      showToast('No active admin access found yet for this account.', 'info');
    }
    return granted;
  }, [resolveAdminAccessForUser, showToast]);

  const signOut = useCallback(
    async (redirectTo = '/admin/login') => {
      if (supabase) {
        await supabase.auth.signOut();
      }
      setUser(null);
      setIsAdmin(false);
      setAdminRole(null);
      setPendingInvite(null);
      setLastInviteStatus('None');
      setIsPasswordRecovery(false);
      setEnquiries([]);
      setLeads([]);
      setSiteVisits([]);
      setAdminUsers([]);
      setAdminInvites([]);
      showToast('Signed out successfully.', 'info');
      navigate(redirectTo);
    },
    [navigate, showToast]
  );

  // Explicit admin starter seed action (idempotent: ignoreDuplicates preserves existing edits)
  const seedStarterData = useCallback(async () => {
    const uid = userRef.current?.uid;
    if (!uid || !isAdmin) {
      showToast('Admin authentication required to sync starter data.', 'error');
      return;
    }
    try {
      const client = getSupabaseClient();
      let synced = 0;

      const propsRows = INITIAL_PROPERTIES.map((p) =>
        mapPropertyToDb({ ...p, createdBy: uid })
      );
      const testRows = INITIAL_TESTIMONIALS.map((t) =>
        mapTestimonialToDb({ ...t, createdBy: uid })
      );
      const enqRows = INITIAL_ENQUIRIES.map((e) => mapEnquiryToDb(e));
      const leadRows = INITIAL_LEADS.map((l) => mapLeadToDb({ ...l, createdBy: uid }));
      const visitRows = INITIAL_VISITS.map((v) => mapSiteVisitToDb({ ...v, createdBy: uid }));
      const agentRows = INITIAL_AGENTS.map((a) => mapAgentToDb({ ...a, createdBy: uid }));
      const settingsRow = mapSettingsToDb({ ...DEFAULT_SITE_SETTINGS, updatedBy: uid });

      const ops = await Promise.all([
        client.from(SUPABASE_TABLES.properties).upsert(propsRows, { onConflict: 'id', ignoreDuplicates: true }),
        client.from(SUPABASE_TABLES.testimonials).upsert(testRows, { onConflict: 'id', ignoreDuplicates: true }),
        client.from(SUPABASE_TABLES.enquiries).upsert(enqRows, { onConflict: 'id', ignoreDuplicates: true }),
        client.from(SUPABASE_TABLES.leads).upsert(leadRows, { onConflict: 'id', ignoreDuplicates: true }),
        client.from(SUPABASE_TABLES.siteVisits).upsert(visitRows, { onConflict: 'id', ignoreDuplicates: true }),
        client.from(SUPABASE_TABLES.agents).upsert(agentRows, { onConflict: 'id', ignoreDuplicates: true }),
        client.from(SUPABASE_TABLES.siteSettings).upsert(settingsRow, { onConflict: 'id', ignoreDuplicates: true }),
      ]);

      for (const res of ops) {
        if (res.error) throw res.error;
        synced += 1;
      }

      setHasDatabaseSeeded(true);
      setDataSource('supabase');
      showToast(
        synced > 0
          ? 'Starter agency records synced to Supabase.'
          : 'Starter agency database is already synced.',
        'success'
      );
      await refreshAdminData();
    } catch (error) {
      handleSupabaseError(error, 'seed', 'starter_data');
    }
  }, [isAdmin, refreshAdminData, showToast]);

  // Public enquiry submission
  const submitEnquiry = useCallback<AppContextValue['submitEnquiry']>(
    async (payload) => {
      const id = safeId('enq');
      const cleanPayload = {
        name: payload.name.trim().slice(0, 120),
        phone: payload.phone.trim().slice(0, 40),
        email: (payload.email || '').trim().slice(0, 160),
        propertyId: (payload.propertyId || '').trim().slice(0, 128),
        propertyTitle: payload.propertyTitle.trim().slice(0, 140),
        propertyCode: (payload.propertyCode || '').trim().slice(0, 40),
        locality: payload.locality.trim().slice(0, 100),
        budget: (payload.budget || '').trim().slice(0, 60),
        purpose: payload.purpose.trim().slice(0, 80),
        source: payload.source,
        message: (payload.message || '').trim().slice(0, 1200),
        status: 'New' as EnquiryStatus,
      };
      try {
        const client = getSupabaseClient();
        const { error } = await client
          .from(SUPABASE_TABLES.enquiries)
          .insert(mapEnquiryToDb({ id, ...cleanPayload }));
        if (error) throw error;
        setEnquiries((prev) => [{ id, ...cleanPayload, receivedLabel: 'Just now' }, ...prev]);
        showToast(getEnquiryConfirmationMessage(cleanPayload.purpose));
        return id;
      } catch (error) {
        handleSupabaseError(error, 'create', `enquiries/${id}`);
      }
    },
    [showToast]
  );

  // Helper: update existing row, or insert full row if it only existed in starter fallback state
  const upsertAdminRow = useCallback(
    async (
      table: string,
      id: string,
      fullRow: DbRow,
      partialUpdates: DbRow,
      includeCreatedBy = true
    ): Promise<'created' | 'updated'> => {
      const uid = userRef.current?.uid;
      if (!uid || !isAdmin) throw new Error('Admin authentication required.');
      const client = getSupabaseClient();
      const { data: existingRow, error: readErr } = await client
        .from(table)
        .select('id')
        .eq('id', id)
        .maybeSingle();
      if (readErr) throw readErr;

      if (existingRow) {
        const updatePayload: DbRow = { ...partialUpdates };
        delete updatePayload.id;
        delete updatePayload.created_by;
        delete updatePayload.created_at;
        delete updatePayload.updated_at;
        const { error } = await client.from(table).update(updatePayload).eq('id', id);
        if (error) throw error;
        return 'updated';
      }

      const insertPayload: DbRow = {
        ...fullRow,
        ...partialUpdates,
        id,
      };
      delete insertPayload.created_at;
      delete insertPayload.updated_at;
      if (includeCreatedBy) {
        insertPayload.created_by = uid;
      } else {
        delete insertPayload.created_by;
      }
      const { error } = await client.from(table).insert(insertPayload);
      if (error) throw error;
      return 'created';
    },
    [isAdmin]
  );

  // Admin: properties
  const saveProperty = useCallback<AppContextValue['saveProperty']>(
    async (payload, existingId) => {
      const uid = userRef.current?.uid;
      if (!uid || !isAdmin) throw new Error('Admin authentication required.');
      const id = existingId || safeId('prop');
      try {
        const client = getSupabaseClient();
        if (existingId) {
          const mapped = mapPropertyToDb(payload);
          await upsertAdminRow(SUPABASE_TABLES.properties, id, mapped, mapped, true);
          setProperties((prev) =>
            prev.map((p) => (p.id === id ? { ...p, ...payload, updatedLabel: 'Just now' } : p))
          );
          showToast('Listing updated successfully.');
        } else {
          const { error } = await client
            .from(SUPABASE_TABLES.properties)
            .insert(mapPropertyToDb({ id, ...payload, createdBy: uid }));
          if (error) throw error;
          setProperties((prev) => [
            { id, ...payload, createdBy: uid, updatedLabel: 'Just now' },
            ...prev,
          ]);
          showToast(
            payload.status === 'Draft' ? 'Draft listing saved.' : 'Property published live!'
          );
        }
        return id;
      } catch (error) {
        handleSupabaseError(error, existingId ? 'update' : 'create', `properties/${id}`);
      }
    },
    [isAdmin, showToast, upsertAdminRow]
  );

  const updatePropertyStatus = useCallback(
    async (id: string, status: ListingStatus) => {
      if (!isAdmin) return;
      const current = properties.find((p) => p.id === id);
      try {
        await upsertAdminRow(
          SUPABASE_TABLES.properties,
          id,
          mapPropertyToDb(current || {}),
          { status },
          true
        );
        setProperties((prev) =>
          prev.map((p) => (p.id === id ? { ...p, status, updatedLabel: 'Just now' } : p))
        );
        showToast(`Property marked as ${status}.`);
      } catch (error) {
        handleSupabaseError(error, 'update', `properties/${id}`);
      }
    },
    [isAdmin, properties, showToast, upsertAdminRow]
  );

  const deleteProperty = useCallback(
    async (id: string) => {
      if (!isAdmin) return;
      try {
        const client = getSupabaseClient();
        const { error } = await client.from(SUPABASE_TABLES.properties).delete().eq('id', id);
        if (error) throw error;
        setProperties((prev) => prev.filter((p) => p.id !== id));
        showToast('Listing deleted.');
      } catch (error) {
        handleSupabaseError(error, 'delete', `properties/${id}`);
      }
    },
    [isAdmin, showToast]
  );

  const bulkUpdateProperties = useCallback(
    async (ids: string[], status: ListingStatus) => {
      const uid = userRef.current?.uid;
      if (!uid || !isAdmin || ids.length === 0) return;
      try {
        const client = getSupabaseClient();
        const { data: existingRows, error: readErr } = await client
          .from(SUPABASE_TABLES.properties)
          .select('id')
          .in('id', ids);
        if (readErr) throw readErr;
        const existingSet = new Set((existingRows || []).map((r) => String((r as DbRow).id)));
        const existingIds = ids.filter((id) => existingSet.has(id));
        const missingIds = ids.filter((id) => !existingSet.has(id));

        if (existingIds.length > 0) {
          const { error } = await client
            .from(SUPABASE_TABLES.properties)
            .update({ status })
            .in('id', existingIds);
          if (error) throw error;
        }
        if (missingIds.length > 0) {
          const toInsert = missingIds
            .map((id) => properties.find((p) => p.id === id))
            .filter((p): p is PropertyRecord => Boolean(p))
            .map((p) => mapPropertyToDb({ ...p, status, createdBy: uid }));
          if (toInsert.length > 0) {
            const { error } = await client.from(SUPABASE_TABLES.properties).insert(toInsert);
            if (error) throw error;
          }
        }
        setProperties((prev) =>
          prev.map((p) => (ids.includes(p.id) ? { ...p, status, updatedLabel: 'Just now' } : p))
        );
        showToast(`Updated ${ids.length} properties to ${status}.`);
      } catch (error) {
        handleSupabaseError(error, 'update', 'properties_bulk');
      }
    },
    [isAdmin, properties, showToast]
  );

  const bulkDeleteProperties = useCallback(
    async (ids: string[]) => {
      if (!isAdmin || ids.length === 0) return;
      try {
        const client = getSupabaseClient();
        const { error } = await client.from(SUPABASE_TABLES.properties).delete().in('id', ids);
        if (error) throw error;
        setProperties((prev) => prev.filter((p) => !ids.includes(p.id)));
        showToast(`Deleted ${ids.length} properties.`);
      } catch (error) {
        handleSupabaseError(error, 'delete', 'properties_bulk');
      }
    },
    [isAdmin, showToast]
  );

  // Admin: leads
  const createLead = useCallback<AppContextValue['createLead']>(
    async (payload) => {
      const uid = userRef.current?.uid;
      if (!uid || !isAdmin) throw new Error('Admin authentication required.');
      const id = safeId('lead');
      try {
        const client = getSupabaseClient();
        const { error } = await client
          .from(SUPABASE_TABLES.leads)
          .insert(mapLeadToDb({ id, ...payload, createdBy: uid }));
        if (error) throw error;
        setLeads((prev) => [{ id, ...payload, createdBy: uid }, ...prev]);
        showToast('New lead added to CRM pipeline.');
      } catch (error) {
        handleSupabaseError(error, 'create', `leads/${id}`);
      }
    },
    [isAdmin, showToast]
  );

  const updateLead = useCallback(
    async (id: string, updates: Partial<LeadRecord>) => {
      if (!isAdmin) return;
      const current = leads.find((l) => l.id === id);
      try {
        await upsertAdminRow(
          SUPABASE_TABLES.leads,
          id,
          mapLeadToDb(current || {}),
          mapLeadToDb(updates),
          true
        );
        setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...updates } : l)));
        showToast('Lead updated.');
      } catch (error) {
        handleSupabaseError(error, 'update', `leads/${id}`);
      }
    },
    [isAdmin, leads, showToast, upsertAdminRow]
  );

  const updateLeadStage = useCallback(
    async (id: string, stage: LeadStage) => {
      await updateLead(id, { stage });
    },
    [updateLead]
  );

  // Admin: enquiries & site visits
  const updateEnquiryStatus = useCallback(
    async (id: string, status: EnquiryStatus) => {
      if (!isAdmin) return;
      const current = enquiries.find((e) => e.id === id);
      try {
        await upsertAdminRow(
          SUPABASE_TABLES.enquiries,
          id,
          mapEnquiryToDb(current || {}),
          { status },
          false
        );
        setEnquiries((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
        showToast(`Enquiry marked as ${status}.`);
      } catch (error) {
        handleSupabaseError(error, 'update', `enquiries/${id}`);
      }
    },
    [enquiries, isAdmin, showToast, upsertAdminRow]
  );

  const createSiteVisit = useCallback<AppContextValue['createSiteVisit']>(
    async (payload) => {
      const uid = userRef.current?.uid;
      if (!uid || !isAdmin) throw new Error('Admin authentication required.');
      const id = safeId('visit');
      try {
        const client = getSupabaseClient();
        const { error } = await client
          .from(SUPABASE_TABLES.siteVisits)
          .insert(mapSiteVisitToDb({ id, ...payload, createdBy: uid }));
        if (error) throw error;
        setSiteVisits((prev) => [{ id, ...payload, createdBy: uid }, ...prev]);
        showToast('Site visit scheduled.');
      } catch (error) {
        handleSupabaseError(error, 'create', `siteVisits/${id}`);
      }
    },
    [isAdmin, showToast]
  );

  const updateSiteVisitStatus = useCallback(
    async (id: string, status: VisitStatus) => {
      if (!isAdmin) return;
      const current = siteVisits.find((v) => v.id === id);
      try {
        await upsertAdminRow(
          SUPABASE_TABLES.siteVisits,
          id,
          mapSiteVisitToDb(current || {}),
          { status },
          true
        );
        setSiteVisits((prev) => prev.map((v) => (v.id === id ? { ...v, status } : v)));
        showToast(`Visit status updated to ${status}.`);
      } catch (error) {
        handleSupabaseError(error, 'update', `siteVisits/${id}`);
      }
    },
    [isAdmin, showToast, siteVisits, upsertAdminRow]
  );

  // Admin: agents
  const createAgent = useCallback<AppContextValue['createAgent']>(
    async (payload) => {
      const uid = userRef.current?.uid;
      if (!uid || !isAdmin) throw new Error('Admin authentication required.');
      const id = safeId('agent');
      try {
        const client = getSupabaseClient();
        const { error } = await client
          .from(SUPABASE_TABLES.agents)
          .insert(mapAgentToDb({ id, ...payload, createdBy: uid }));
        if (error) throw error;
        setAgents((prev) => [{ id, ...payload, createdBy: uid }, ...prev]);
        showToast('Advisor added to team roster.');
        return id;
      } catch (error) {
        handleSupabaseError(error, 'create', `agents/${id}`);
      }
    },
    [isAdmin, showToast]
  );

  const updateAgent = useCallback(
    async (id: string, updates: Partial<AgentRecord>) => {
      if (!isAdmin) return;
      const current = agents.find((a) => a.id === id);
      try {
        await upsertAdminRow(
          SUPABASE_TABLES.agents,
          id,
          mapAgentToDb(current || {}),
          mapAgentToDb(updates),
          true
        );
        setAgents((prev) => prev.map((a) => (a.id === id ? { ...a, ...updates } : a)));
        showToast('Advisor settings updated.');
      } catch (error) {
        handleSupabaseError(error, 'update', `agents/${id}`);
      }
    },
    [agents, isAdmin, showToast, upsertAdminRow]
  );

  const createBrokerInvite = useCallback<AppContextValue['createBrokerInvite']>(
    async ({ name, email, role, accessRole, agentId }) => {
      const uid = userRef.current?.uid;
      if (!uid || !isAdmin) throw new Error('Admin authentication required.');
      const emailKey = email.trim().toLowerCase();
      const inviteCode = generateInviteCode();
      const record: AdminInviteRecord = {
        email: emailKey,
        name: name.trim().slice(0, 100),
        role,
        accessRole,
        inviteCode,
        ...(agentId ? { agentId } : {}),
        status: 'Pending',
        invitedBy: uid,
      };
      try {
        const client = getSupabaseClient();
        const { error } = await client
          .from(SUPABASE_TABLES.adminInvites)
          .upsert(mapAdminInviteToDb(record), { onConflict: 'email' });
        if (error) throw error;
        setAdminInvites((prev) => [record, ...prev.filter((i) => i.email !== emailKey)]);
        showToast(`Invite code generated for ${emailKey}.`);
        return record;
      } catch (error) {
        handleSupabaseError(error, 'write', `admin_invites/${emailKey}`);
      }
    },
    [isAdmin, showToast]
  );

  const regenerateInviteCode = useCallback(
    async (email: string) => {
      const uid = userRef.current?.uid;
      if (!uid || !isAdmin) throw new Error('Admin authentication required.');
      const emailKey = email.trim().toLowerCase();
      const nextCode = generateInviteCode();
      try {
        const client = getSupabaseClient();
        const { error } = await client
          .from(SUPABASE_TABLES.adminInvites)
          .update({ invite_code: nextCode, status: 'Pending' })
          .eq('email', emailKey);
        if (error) throw error;
        setAdminInvites((prev) =>
          prev.map((i) =>
            i.email === emailKey ? { ...i, inviteCode: nextCode, status: 'Pending' } : i
          )
        );
        showToast(`New invite code generated for ${emailKey}.`);
        return nextCode;
      } catch (error) {
        handleSupabaseError(error, 'update', `admin_invites/${emailKey}`);
      }
    },
    [isAdmin, showToast]
  );

  const revokeBrokerInvite = useCallback(
    async (email: string) => {
      if (!isAdmin) return;
      const emailKey = email.trim().toLowerCase();
      try {
        const client = getSupabaseClient();
        const { error } = await client
          .from(SUPABASE_TABLES.adminInvites)
          .update({ status: 'Revoked' })
          .eq('email', emailKey);
        if (error) throw error;
        setAdminInvites((prev) =>
          prev.map((i) => (i.email === emailKey ? { ...i, status: 'Revoked' } : i))
        );
        showToast(`Invite revoked for ${emailKey}.`, 'info');
      } catch (error) {
        handleSupabaseError(error, 'update', `admin_invites/${emailKey}`);
      }
    },
    [isAdmin, showToast]
  );

  const revokeAdminAccess = useCallback(
    async (targetUid: string, email?: string) => {
      if (!isAdmin) return;
      try {
        const client = getSupabaseClient();
        const { error } = await client.from(SUPABASE_TABLES.admins).delete().eq('uid', targetUid);
        if (error) throw error;
        setAdminUsers((prev) => prev.filter((a) => a.uid !== targetUid));
        if (email) {
          const emailKey = email.trim().toLowerCase();
          await client
            .from(SUPABASE_TABLES.adminInvites)
            .update({ status: 'Revoked' })
            .eq('email', emailKey);
          setAdminInvites((prev) =>
            prev.map((i) => (i.email === emailKey ? { ...i, status: 'Revoked' } : i))
          );
        }
        showToast('Console access revoked.', 'info');
      } catch (error) {
        handleSupabaseError(error, 'delete', `admins/${targetUid}`);
      }
    },
    [isAdmin, showToast]
  );

  const acceptBrokerInvite = useCallback(
    async (code: string) => {
      const currentUser = userRef.current;
      if (!currentUser || !currentUser.email || !currentUser.emailVerified) {
        showToast('Please sign in with your verified email account first.', 'error');
        return false;
      }
      try {
        const client = getSupabaseClient();
        const { data, error } = await client.rpc('claim_admin_invite', {
          p_invite_code: code.trim().toUpperCase(),
        });
        if (error) {
          showToast(error.message || 'Invalid or expired invite code.', 'error');
          return false;
        }
        const role =
          (data as { role?: AdminAccessRole } | null)?.role === 'Principal Broker'
            ? 'Principal Broker'
            : 'Admin';
        setPendingInvite(null);
        setIsAdmin(true);
        setAdminRole(role);
        setLastInviteStatus('Accepted');
        showToast('Welcome aboard! Console access activated.');
        return true;
      } catch (error) {
        handleSupabaseError(error, 'rpc', 'claim_admin_invite');
      }
    },
    [showToast]
  );

  // Admin: testimonials
  const createTestimonial = useCallback<AppContextValue['createTestimonial']>(
    async (payload) => {
      const uid = userRef.current?.uid;
      if (!uid || !isAdmin) throw new Error('Admin authentication required.');
      const id = safeId('test');
      try {
        const client = getSupabaseClient();
        const { error } = await client
          .from(SUPABASE_TABLES.testimonials)
          .insert(mapTestimonialToDb({ id, ...payload, createdBy: uid }));
        if (error) throw error;
        setTestimonials((prev) => [{ id, ...payload, createdBy: uid }, ...prev]);
        showToast('Client testimonial added.');
      } catch (error) {
        handleSupabaseError(error, 'create', `testimonials/${id}`);
      }
    },
    [isAdmin, showToast]
  );

  const updateTestimonial = useCallback<AppContextValue['updateTestimonial']>(
    async (id, updates) => {
      if (!isAdmin) return;
      const current = testimonials.find((t) => t.id === id);
      try {
        await upsertAdminRow(
          SUPABASE_TABLES.testimonials,
          id,
          mapTestimonialToDb(current || {}),
          mapTestimonialToDb(updates),
          true
        );
        setTestimonials((prev) =>
          prev.map((t) => (t.id === id ? { ...t, ...updates } : t))
        );
        showToast('Testimonial updated.');
      } catch (error) {
        handleSupabaseError(error, 'update', `testimonials/${id}`);
      }
    },
    [isAdmin, showToast, testimonials, upsertAdminRow]
  );

  const updateTestimonialStatus = useCallback(
    async (id: string, status: TestimonialStatus) => {
      if (!isAdmin) return;
      const current = testimonials.find((t) => t.id === id);
      try {
        await upsertAdminRow(
          SUPABASE_TABLES.testimonials,
          id,
          mapTestimonialToDb(current || {}),
          { status },
          true
        );
        setTestimonials((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
        showToast(`Testimonial marked as ${status}.`);
      } catch (error) {
        handleSupabaseError(error, 'update', `testimonials/${id}`);
      }
    },
    [isAdmin, showToast, testimonials, upsertAdminRow]
  );

  const deleteTestimonial = useCallback(
    async (id: string) => {
      if (!isAdmin) return;
      try {
        const client = getSupabaseClient();
        const { error } = await client.from(SUPABASE_TABLES.testimonials).delete().eq('id', id);
        if (error) throw error;
        setTestimonials((prev) => prev.filter((t) => t.id !== id));
        showToast('Testimonial removed.');
      } catch (error) {
        handleSupabaseError(error, 'delete', `testimonials/${id}`);
      }
    },
    [isAdmin, showToast]
  );

  // Admin: brand & website settings
  const saveSettings = useCallback(
    async (updates: SiteSettings) => {
      const uid = userRef.current?.uid;
      if (!uid || !isAdmin) throw new Error('Admin authentication required.');
      try {
        const client = getSupabaseClient();
        const { error } = await client
          .from(SUPABASE_TABLES.siteSettings)
          .upsert(mapSettingsToDb({ ...updates, updatedBy: uid }), { onConflict: 'id' });
        if (error) throw error;
        setSettings(updates);
        applyBrandCssVariables(updates);
        showToast('Brand configuration published across website & CRM.');
      } catch (error) {
        handleSupabaseError(error, 'write', 'site_settings/brand');
      }
    },
    [isAdmin, showToast]
  );

  // Coordinated Pipeline Cycle Actions
  const actorLabel = useMemo(
    () => user?.displayName?.split(' ')[0] || adminRole || 'Admin',
    [user, adminRole]
  );

  const transitionLeadStageWithSync = useCallback<AppContextValue['transitionLeadStageWithSync']>(
    async (id, toStage, options) => {
      if (!isAdmin) return false;
      const current = leads.find((l) => l.id === id);
      if (!current) return false;

      if (!canTransitionLeadStage(current.stage, toStage)) {
        showToast(
          `Cannot jump directly from ${current.stage} to ${toStage}. Follow the pipeline stages in order.`,
          'error'
        );
        return false;
      }

      const nextNotes = appendStageLogNote(
        current.notes,
        current.stage,
        toStage,
        actorLabel,
        options?.reason
      );

      const updates: Partial<LeadRecord> = {
        stage: toStage,
        notes: nextNotes.slice(0, MAX_NOTES_LENGTH),
        ...(toStage === 'Converted'
          ? { highlightTag: 'Closed Won', nextFollowUp: 'Handover complete' }
          : toStage === 'Lost'
          ? { highlightTag: 'Closed Lost', nextFollowUp: 'Re-engage later' }
          : toStage === 'Negotiation'
          ? { highlightTag: 'Offer Active' }
          : current.stage === 'Lost'
          ? { highlightTag: 'Reopened' }
          : {}),
      };

      try {
        await upsertAdminRow(
          SUPABASE_TABLES.leads,
          id,
          mapLeadToDb(current),
          mapLeadToDb(updates),
          true
        );
        setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...updates } : l)));

        const linkedEnquiry = findMatchingEnquiry(enquiries, {
          phone: current.phone,
          email: current.email,
          name: current.name,
        });
        if (linkedEnquiry) {
          let nextEnqStatus: EnquiryStatus | null = null;
          if (toStage === 'Converted' && linkedEnquiry.status !== 'Converted') {
            nextEnqStatus = 'Converted';
          } else if (toStage === 'Lost' && linkedEnquiry.status !== 'Closed') {
            nextEnqStatus = 'Closed';
          } else if (
            toStage === 'Contacted' &&
            linkedEnquiry.status === 'New' &&
            canTransitionEnquiryStatus('New', 'Contacted')
          ) {
            nextEnqStatus = 'Contacted';
          } else if (toStage === 'Site Visit' && linkedEnquiry.status !== 'Visit Scheduled') {
            nextEnqStatus = 'Visit Scheduled';
          }
          if (nextEnqStatus) {
            await upsertAdminRow(
              SUPABASE_TABLES.enquiries,
              linkedEnquiry.id,
              mapEnquiryToDb(linkedEnquiry),
              { status: nextEnqStatus },
              false
            );
            setEnquiries((prev) =>
              prev.map((e) => (e.id === linkedEnquiry.id ? { ...e, status: nextEnqStatus! } : e))
            );
          }
        }

        if (options?.syncPropertyStatus) {
          const linkedProperty = findMatchingProperty(properties, {
            propertyId: options.propertyId || linkedEnquiry?.propertyId,
            propertyCode: linkedEnquiry?.propertyCode,
            propertyTitle: linkedEnquiry?.propertyTitle,
            notes: current.notes,
          });
          if (linkedProperty) {
            const targetPropStatus: ListingStatus | null =
              toStage === 'Negotiation' && linkedProperty.status === 'Published'
                ? 'Under Negotiation'
                : toStage === 'Converted'
                ? getPropertyStatusForConvertedLead(current.purpose)
                : null;
            if (targetPropStatus && targetPropStatus !== linkedProperty.status) {
              await upsertAdminRow(
                SUPABASE_TABLES.properties,
                linkedProperty.id,
                mapPropertyToDb(linkedProperty),
                { status: targetPropStatus },
                true
              );
              setProperties((prev) =>
                prev.map((p) =>
                  p.id === linkedProperty.id
                    ? { ...p, status: targetPropStatus, updatedLabel: 'Just now' }
                    : p
                )
              );
            }
          }
        }

        showToast(`Lead moved: ${current.stage} → ${toStage}.`);
        return true;
      } catch (error) {
        handleSupabaseError(error, 'update', `leads/${id}`);
      }
    },
    [actorLabel, enquiries, isAdmin, leads, properties, showToast, upsertAdminRow]
  );

  const promoteEnquiryToLead = useCallback<AppContextValue['promoteEnquiryToLead']>(
    async (enquiryId) => {
      const uid = userRef.current?.uid;
      if (!uid || !isAdmin) return null;
      const enquiry = enquiries.find((e) => e.id === enquiryId);
      if (!enquiry) return null;

      const existingLead = findMatchingLead(leads, {
        phone: enquiry.phone,
        email: enquiry.email,
        name: enquiry.name,
      });
      if (existingLead) {
        showToast(`${enquiry.name} is already in the pipeline (${existingLead.stage}).`, 'info');
        return existingLead;
      }

      const assignedAgent =
        agents.find(
          (a) =>
            a.routingActive &&
            a.territories.toLowerCase().includes((enquiry.locality || '').toLowerCase())
        )?.name ||
        agents.find((a) => a.routingActive)?.name ||
        agents[0]?.name ||
        'Rohan Kulkarni';

      const linkedProperty = findMatchingProperty(properties, {
        propertyId: enquiry.propertyId,
        propertyCode: enquiry.propertyCode,
        propertyTitle: enquiry.propertyTitle,
      });

      const id = safeId('lead');
      const codePrefix = enquiry.propertyCode ? `[${enquiry.propertyCode}] ` : '';
      const rawNotes = `${codePrefix}Enquiry: ${enquiry.propertyTitle}${
        enquiry.message ? `\n${enquiry.message}` : ''
      }`;
      const seededNotes = appendStageLogNote(rawNotes, 'Enquiry', 'Contacted', actorLabel, `From ${enquiry.source}`);
      const resolvedPurpose = linkedProperty
        ? normalizeLeadPurpose(enquiry.purpose || linkedProperty.purpose)
        : normalizeLeadPurpose(enquiry.purpose);
      const newLead: Omit<LeadRecord, 'id' | 'createdAt' | 'updatedAt'> = {
        name: enquiry.name.slice(0, 120),
        phone: (enquiry.phone || '').slice(0, 40),
        email: (enquiry.email || '').slice(0, 160),
        purpose: resolvedPurpose,
        configuration: (linkedProperty?.configuration || 'Standard').slice(0, 60),
        locality: (enquiry.locality || linkedProperty?.locality || 'Vashi').slice(0, 120),
        budget: (enquiry.budget || linkedProperty?.priceDisplay || 'On Request').slice(0, 60),
        source: enquiry.source.slice(0, 60),
        agentName: assignedAgent.slice(0, 80),
        stage: 'Contacted',
        highlightTag: enquiry.propertyCode
          ? enquiry.propertyCode.slice(0, 60)
          : linkedProperty?.code
          ? linkedProperty.code.slice(0, 60)
          : 'From Enquiry',
        nextFollowUp: 'Today, qualify budget',
        notes: seededNotes.slice(0, MAX_NOTES_LENGTH),
        createdBy: uid,
      };

      try {
        const client = getSupabaseClient();
        const { error } = await client
          .from(SUPABASE_TABLES.leads)
          .insert(mapLeadToDb({ id, ...newLead }));
        if (error) throw error;
        const fullLead: LeadRecord = { id, ...newLead };
        setLeads((prev) => [fullLead, ...prev]);

        if (enquiry.status === 'New') {
          await upsertAdminRow(
            SUPABASE_TABLES.enquiries,
            enquiry.id,
            mapEnquiryToDb(enquiry),
            { status: 'Contacted' },
            false
          );
          setEnquiries((prev) =>
            prev.map((e) => (e.id === enquiry.id ? { ...e, status: 'Contacted' } : e))
          );
        }

        showToast(`${enquiry.name} promoted to Leads Pipeline (Contacted).`);
        return fullLead;
      } catch (error) {
        handleSupabaseError(error, 'create', `leads/${id}`);
      }
    },
    [actorLabel, agents, enquiries, isAdmin, leads, properties, showToast, upsertAdminRow]
  );

  const scheduleVisitWithSync = useCallback<AppContextValue['scheduleVisitWithSync']>(
    async (payload, options) => {
      const uid = userRef.current?.uid;
      if (!uid || !isAdmin) throw new Error('Admin authentication required.');
      const visitId = safeId('visit');

      try {
        const client = getSupabaseClient();
        const { error: visitErr } = await client
          .from(SUPABASE_TABLES.siteVisits)
          .insert(mapSiteVisitToDb({ id: visitId, ...payload, createdBy: uid }));
        if (visitErr) throw visitErr;
        setSiteVisits((prev) => [{ id: visitId, ...payload, createdBy: uid }, ...prev]);

        const enquiry =
          (options?.enquiryId ? enquiries.find((e) => e.id === options.enquiryId) : undefined) ||
          findMatchingEnquiry(enquiries, {
            phone: payload.prospectPhone,
            name: payload.prospectName,
          });
        if (enquiry && enquiry.status !== 'Converted' && enquiry.status !== 'Visit Scheduled') {
          await upsertAdminRow(
            SUPABASE_TABLES.enquiries,
            enquiry.id,
            mapEnquiryToDb(enquiry),
            { status: 'Visit Scheduled' },
            false
          );
          setEnquiries((prev) =>
            prev.map((e) => (e.id === enquiry.id ? { ...e, status: 'Visit Scheduled' } : e))
          );
        }

        const existingLead =
          (options?.leadId ? leads.find((l) => l.id === options.leadId) : undefined) ||
          findMatchingLead(leads, {
            phone: payload.prospectPhone,
            email: enquiry?.email,
            name: payload.prospectName,
          });

        const followUpLabel = `${payload.dateLabel}, ${payload.timeSlot}`.slice(0, MAX_NEXT_FOLLOWUP_LENGTH);

        if (existingLead) {
          const nextStage: LeadStage =
            existingLead.stage === 'Negotiation' || existingLead.stage === 'Converted'
              ? existingLead.stage
              : 'Site Visit';
          const updatedNotes = appendStageLogNote(
            existingLead.notes,
            existingLead.stage,
            nextStage,
            actorLabel,
            `${payload.tourType} scheduled: ${payload.propertyTitle} (${payload.dateLabel} ${payload.timeSlot})`
          );
          const leadUpdates: Partial<LeadRecord> = {
            stage: nextStage,
            nextFollowUp: followUpLabel,
            notes: updatedNotes.slice(0, MAX_NOTES_LENGTH),
            agentName: payload.agentName || existingLead.agentName,
            ...(payload.propertyCode ? { highlightTag: payload.propertyCode.slice(0, 60) } : {}),
          };
          await upsertAdminRow(
            SUPABASE_TABLES.leads,
            existingLead.id,
            mapLeadToDb(existingLead),
            mapLeadToDb(leadUpdates),
            true
          );
          setLeads((prev) =>
            prev.map((l) => (l.id === existingLead.id ? { ...l, ...leadUpdates } : l))
          );
        } else {
          const prop = properties.find((p) => p.id === payload.propertyId);
          const newLeadId = safeId('lead');
          const createdLead: Omit<LeadRecord, 'id' | 'createdAt' | 'updatedAt'> = {
            name: payload.prospectName.slice(0, 120),
            phone: (payload.prospectPhone || '').slice(0, 40),
            email: (enquiry?.email || '').slice(0, 160),
            purpose: prop ? normalizeLeadPurpose(prop.purpose) : 'Buy',
            configuration: prop?.configuration || 'Standard',
            locality: (payload.locality || prop?.locality || 'Vashi').slice(0, 120),
            budget: enquiry?.budget || prop?.priceDisplay || 'On Request',
            source: enquiry?.source || 'Website',
            agentName: payload.agentName,
            stage: 'Site Visit',
            highlightTag: (payload.propertyCode || 'Visit Booked').slice(0, 60),
            nextFollowUp: followUpLabel,
            notes: appendStageLogNote(
              `${payload.propertyCode ? `[${payload.propertyCode}] ` : ''}${payload.propertyTitle}`,
              'Enquiry',
              'Site Visit',
              actorLabel,
              `${payload.tourType} booked`
            ),
            createdBy: uid,
          };
          const { error: leadErr } = await client
            .from(SUPABASE_TABLES.leads)
            .insert(mapLeadToDb({ id: newLeadId, ...createdLead }));
          if (leadErr) throw leadErr;
          setLeads((prev) => [{ id: newLeadId, ...createdLead }, ...prev]);
        }

        showToast('Site visit booked & pipeline synced to Site Visit.');
      } catch (error) {
        handleSupabaseError(error, 'create', `siteVisits/${visitId}`);
      }
    },
    [actorLabel, enquiries, isAdmin, leads, properties, showToast, upsertAdminRow]
  );

  const completeVisitWithSync = useCallback<AppContextValue['completeVisitWithSync']>(
    async (visitId, advanceLeadToNegotiation = false) => {
      if (!isAdmin) return;
      const visit = siteVisits.find((v) => v.id === visitId);
      if (!visit) return;
      if (!canTransitionVisitStatus(visit.status, 'Completed')) {
        showToast(`Visit is already ${visit.status}.`, 'info');
        return;
      }

      try {
        await upsertAdminRow(
          SUPABASE_TABLES.siteVisits,
          visit.id,
          mapSiteVisitToDb(visit),
          { status: 'Completed' },
          true
        );
        setSiteVisits((prev) =>
          prev.map((v) => (v.id === visit.id ? { ...v, status: 'Completed' } : v))
        );

        const matchedLead = findMatchingLead(leads, {
          phone: visit.prospectPhone,
          name: visit.prospectName,
        });
        if (matchedLead) {
          const canAdvance =
            advanceLeadToNegotiation && canTransitionLeadStage(matchedLead.stage, 'Negotiation');
          const nextStage: LeadStage = canAdvance ? 'Negotiation' : matchedLead.stage;
          const nextNotes = appendStageLogNote(
            matchedLead.notes,
            matchedLead.stage,
            nextStage,
            actorLabel,
            `Site visit completed at ${visit.propertyTitle}`
          );
          const updates: Partial<LeadRecord> = {
            stage: nextStage,
            notes: nextNotes.slice(0, MAX_NOTES_LENGTH),
            nextFollowUp: canAdvance ? 'Follow up on offer terms' : 'Capture viewing feedback',
            ...(canAdvance ? { highlightTag: 'Offer Active' } : {}),
          };
          await upsertAdminRow(
            SUPABASE_TABLES.leads,
            matchedLead.id,
            mapLeadToDb(matchedLead),
            mapLeadToDb(updates),
            true
          );
          setLeads((prev) =>
            prev.map((l) => (l.id === matchedLead.id ? { ...l, ...updates } : l))
          );

          if (canAdvance && visit.propertyId) {
            const prop = properties.find((p) => p.id === visit.propertyId);
            if (prop && prop.status === 'Published') {
              await upsertAdminRow(
                SUPABASE_TABLES.properties,
                prop.id,
                mapPropertyToDb(prop),
                { status: 'Under Negotiation' },
                true
              );
              setProperties((prev) =>
                prev.map((p) =>
                  p.id === prop.id ? { ...p, status: 'Under Negotiation', updatedLabel: 'Just now' } : p
                )
              );
            }
          }
        }

        showToast(
          advanceLeadToNegotiation
            ? 'Visit completed & lead moved to Negotiation.'
            : 'Site visit marked as Completed.'
        );
      } catch (error) {
        handleSupabaseError(error, 'update', `siteVisits/${visitId}`);
      }
    },
    [actorLabel, isAdmin, leads, properties, showToast, siteVisits, upsertAdminRow]
  );

  const approveBrokerAccessRequest = useCallback<AppContextValue['approveBrokerAccessRequest']>(
    async (enquiryId, role = 'Senior Advisor', accessRole = 'Admin') => {
      if (!isAdmin) return null;
      const enquiry = enquiries.find((e) => e.id === enquiryId);
      if (!enquiry || !enquiry.email) {
        showToast('A valid email address is required to issue an invite.', 'error');
        return null;
      }

      const emailKey = enquiry.email.trim().toLowerCase();
      const existingAgent = agents.find((a) => (a.email || '').trim().toLowerCase() === emailKey);
      const agentId =
        existingAgent?.id ||
        (await createAgent({
          name: enquiry.name.trim(),
          initials: getInitials(enquiry.name),
          email: emailKey,
          phone: enquiry.phone || '+91 98200 00000',
          role,
          reraId:
            enquiry.propertyCode && enquiry.propertyCode !== 'ONBOARD'
              ? enquiry.propertyCode
              : `A5170000${Math.floor(1000 + Math.random() * 8999)}`,
          territories: enquiry.locality || 'Vashi, Seawoods',
          activeLeads: 0,
          dealsCount: 0,
          volumeLabel: '₹0 Cr',
          avgSlaMinutes: 12,
          routingActive: true,
        }));

      const invite = await createBrokerInvite({
        name: enquiry.name.trim(),
        email: emailKey,
        role,
        accessRole: role === 'Principal Broker' ? 'Principal Broker' : accessRole,
        agentId,
      });

      await upsertAdminRow(
        SUPABASE_TABLES.enquiries,
        enquiry.id,
        mapEnquiryToDb(enquiry),
        { status: 'Converted' },
        false
      );
      setEnquiries((prev) =>
        prev.map((e) => (e.id === enquiry.id ? { ...e, status: 'Converted' } : e))
      );

      return invite;
    },
    [agents, createAgent, createBrokerInvite, enquiries, isAdmin, showToast, upsertAdminRow]
  );

  const declineBrokerAccessRequest = useCallback<AppContextValue['declineBrokerAccessRequest']>(
    async (enquiryId) => {
      if (!isAdmin) return;
      const enquiry = enquiries.find((e) => e.id === enquiryId);
      if (!enquiry) return;
      try {
        await upsertAdminRow(
          SUPABASE_TABLES.enquiries,
          enquiry.id,
          mapEnquiryToDb(enquiry),
          { status: 'Closed' },
          false
        );
        setEnquiries((prev) =>
          prev.map((e) => (e.id === enquiry.id ? { ...e, status: 'Closed' } : e))
        );
        showToast(`Declined access request from ${enquiry.name}.`, 'info');
      } catch (error) {
        handleSupabaseError(error, 'update', `enquiries/${enquiry.id}`);
      }
    },
    [enquiries, isAdmin, showToast, upsertAdminRow]
  );

  const publishedProperties = useMemo(
    () => properties.filter((p) => p.status === 'Published'),
    [properties]
  );

  const publishedTestimonials = useMemo(
    () => testimonials.filter((t) => t.status === 'Published'),
    [testimonials]
  );

  const value: AppContextValue = {
    route,
    navigate,
    user,
    authReady,
    isAdmin,
    adminRole,
    checkingAdmin,
    lastInviteStatus,
    isPasswordRecovery,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordResetEmail,
    updatePassword,
    resendConfirmationEmail,
    recheckAdminAccess,
    signOut,
    properties,
    publishedProperties,
    testimonials,
    publishedTestimonials,
    enquiries,
    leads,
    siteVisits,
    agents,
    adminUsers,
    adminInvites,
    pendingInvite,
    settings,
    dataSource,
    adminLoading,
    hasDatabaseSeeded,
    favorites,
    toggleFavorite,
    toast,
    showToast,
    dismissToast,
    refreshAdminData,
    refreshPublicData,
    seedStarterData,
    submitEnquiry,
    saveProperty,
    updatePropertyStatus,
    deleteProperty,
    bulkUpdateProperties,
    bulkDeleteProperties,
    createLead,
    updateLead,
    updateLeadStage,
    transitionLeadStageWithSync,
    promoteEnquiryToLead,
    scheduleVisitWithSync,
    completeVisitWithSync,
    approveBrokerAccessRequest,
    declineBrokerAccessRequest,
    updateEnquiryStatus,
    createSiteVisit,
    updateSiteVisitStatus,
    createAgent,
    updateAgent,
    createBrokerInvite,
    regenerateInviteCode,
    revokeBrokerInvite,
    revokeAdminAccess,
    acceptBrokerInvite,
    createTestimonial,
    updateTestimonial,
    updateTestimonialStatus,
    deleteTestimonial,
    saveSettings,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
