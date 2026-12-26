import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  testConnection,
} from '../lib/firebase';
import { applyBrandCssVariables, safeId } from '../lib/utils';
import { prepareDocForCreate, prepareDocForUpdate } from '../lib/firestoreSanitize';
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
import { getInitials } from '../lib/utils';
import {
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
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  adminRole: AdminAccessRole | null;
  checkingAdmin: boolean;
  lastInviteStatus: AdminInviteStatus | 'None';
  signInWithGoogle: () => Promise<boolean>;
  recheckAdminAccess: () => Promise<boolean>;
  signOut: () => Promise<void>;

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
  dataSource: 'seed' | 'firestore';
  adminLoading: boolean;
  hasFirestoreSeeded: boolean;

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

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined && k !== 'id') {
      out[k] = v;
    }
  }
  return out;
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
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminRole, setAdminRole] = useState<AdminAccessRole | null>(null);
  const [checkingAdmin, setCheckingAdmin] = useState(false);
  const [lastInviteStatus, setLastInviteStatus] = useState<AdminInviteStatus | 'None'>('None');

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
  const [dataSource, setDataSource] = useState<'seed' | 'firestore'>('seed');
  const [adminLoading, setAdminLoading] = useState(false);
  const [hasFirestoreSeeded, setHasFirestoreSeeded] = useState(false);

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

  // Startup connection check
  useEffect(() => {
    void testConnection();
  }, []);

  // Load public catalog & settings from Firestore
  const refreshPublicData = useCallback(async () => {
    try {
      const settingsSnap = await getDoc(doc(db, 'siteSettings', 'brand'));
      if (settingsSnap.exists()) {
        const data = settingsSnap.data() as Partial<SiteSettings>;
        setSettings((prev) => ({
          ...prev,
          ...data,
          heroBackgroundUrl: isLegacyStitchUrl(data.heroBackgroundUrl)
            ? prev.heroBackgroundUrl
            : data.heroBackgroundUrl!,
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

      const propsQ = query(
        collection(db, 'properties'),
        where('status', '==', 'Published'),
        limit(50)
      );
      const propsSnap = await getDocs(propsQ);
      if (!propsSnap.empty) {
        const list = propsSnap.docs.map((d) =>
          hydratePropertyMedia({
            id: d.id,
            ...(d.data() as Omit<PropertyRecord, 'id'>),
          })
        );
        setProperties(list);
        setDataSource('firestore');
        setHasFirestoreSeeded(true);
      }

      const testQ = query(
        collection(db, 'testimonials'),
        where('status', '==', 'Published'),
        limit(20)
      );
      const testSnap = await getDocs(testQ);
      if (!testSnap.empty) {
        const list = testSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<TestimonialRecord, 'id'>),
        }));
        setTestimonials(list);
      }
    } catch (error) {
      // Keep graceful starter catalog visible for public storefront if rules deny or offline
      console.warn('Public Firestore fetch fallback active:', error);
    }
  }, []);

  useEffect(() => {
    void refreshPublicData();
  }, [refreshPublicData]);

  // Unified admin access resolver shared by auth listener, sign-in, and manual refresh
  const resolveAdminAccessForUser = useCallback(async (targetUser: User | null): Promise<boolean> => {
    if (!targetUser) {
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

      const adminDoc = await getDoc(doc(db, 'admins', targetUser.uid));
      if (adminDoc.exists()) {
        const data = adminDoc.data() as Partial<AdminUserRecord>;
        setIsAdmin(true);
        setAdminRole(data.role === 'Principal Broker' ? 'Principal Broker' : 'Admin');
        setPendingInvite(null);
        setLastInviteStatus('Accepted');
        return true;
      }

      setIsAdmin(false);
      setAdminRole(null);

      if (targetUser.emailVerified && targetUser.email) {
        const emailKey = targetUser.email.trim().toLowerCase();
        try {
          const inviteSnap = await getDoc(doc(db, 'adminInvites', emailKey));
          if (inviteSnap.exists()) {
            const inviteData = inviteSnap.data() as AdminInviteRecord;
            setLastInviteStatus(inviteData.status);
            setPendingInvite(inviteData.status === 'Pending' ? inviteData : null);
          } else {
            setLastInviteStatus('None');
            setPendingInvite(null);
          }
        } catch {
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

  // Auth listener & admin role check
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      await resolveAdminAccessForUser(nextUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, [resolveAdminAccessForUser]);

  const refreshAdminData = useCallback(async () => {
    if (!auth.currentUser || !isAdmin) return;
    setAdminLoading(true);
    try {
      const [
        propsSnap,
        enqSnap,
        leadsSnap,
        visitsSnap,
        agentsSnap,
        testSnap,
        settingsSnap,
        adminsSnap,
        invitesSnap,
      ] = await Promise.all([
        getDocs(query(collection(db, 'properties'), limit(100))),
        getDocs(query(collection(db, 'enquiries'), limit(100))),
        getDocs(query(collection(db, 'leads'), limit(100))),
        getDocs(query(collection(db, 'siteVisits'), limit(100))),
        getDocs(query(collection(db, 'agents'), limit(50))),
        getDocs(query(collection(db, 'testimonials'), limit(50))),
        getDoc(doc(db, 'siteSettings', 'brand')),
        getDocs(query(collection(db, 'admins'), limit(50))),
        getDocs(query(collection(db, 'adminInvites'), limit(50))),
      ]);

      setAdminUsers(
        adminsSnap.docs.map((d) => ({
          uid: d.id,
          ...(d.data() as Omit<AdminUserRecord, 'uid'>),
        }))
      );
      setAdminInvites(
        invitesSnap.docs.map((d) => ({
          ...(d.data() as AdminInviteRecord),
          email: d.id,
        }))
      );

      const coreSeeded =
        !propsSnap.empty && !agentsSnap.empty && !leadsSnap.empty && settingsSnap.exists();
      const anySeeded =
        !propsSnap.empty ||
        !enqSnap.empty ||
        !leadsSnap.empty ||
        !visitsSnap.empty ||
        !agentsSnap.empty ||
        !testSnap.empty ||
        settingsSnap.exists();

      setHasFirestoreSeeded(coreSeeded);

      if (anySeeded) {
        setDataSource('firestore');
        if (!propsSnap.empty) {
          setProperties(
            propsSnap.docs.map((d) =>
              hydratePropertyMedia({ id: d.id, ...(d.data() as Omit<PropertyRecord, 'id'>) })
            )
          );
        }
        if (!enqSnap.empty) {
          setEnquiries(
            enqSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EnquiryRecord, 'id'>) }))
          );
        }
        if (!leadsSnap.empty) {
          setLeads(
            leadsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LeadRecord, 'id'>) }))
          );
        }
        if (!visitsSnap.empty) {
          setSiteVisits(
            visitsSnap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<SiteVisitRecord, 'id'>),
            }))
          );
        }
        if (!agentsSnap.empty) {
          setAgents(
            agentsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AgentRecord, 'id'>) }))
          );
        }
        if (!testSnap.empty) {
          setTestimonials(
            testSnap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<TestimonialRecord, 'id'>),
            }))
          );
        }
        if (settingsSnap.exists()) {
          const data = settingsSnap.data() as Partial<SiteSettings>;
          setSettings((prev) => ({
            ...prev,
            ...data,
            heroBackgroundUrl: isLegacyStitchUrl(data.heroBackgroundUrl)
              ? prev.heroBackgroundUrl
              : data.heroBackgroundUrl!,
            sectionsEnabled: { ...prev.sectionsEnabled, ...(data.sectionsEnabled || {}) },
            routingRules: { ...prev.routingRules, ...(data.routingRules || {}) },
          }));
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'admin_dashboard');
    } finally {
      setAdminLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (authReady && user && isAdmin) {
      void refreshAdminData().catch(() => {
        showToast('Unable to load live admin data. Please check permissions.', 'error');
      });
    }
  }, [authReady, user, isAdmin, refreshAdminData, showToast]);

  const signInWithGoogle = useCallback(async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const signedIn = result.user;
      setUser(signedIn);
      const granted = await resolveAdminAccessForUser(signedIn);
      if (granted) {
        showToast(`Welcome back, ${signedIn.displayName || 'Advisor'}.`);
        return true;
      }
      if (signedIn.emailVerified && signedIn.email) {
        const emailKey = signedIn.email.trim().toLowerCase();
        try {
          const inviteSnap = await getDoc(doc(db, 'adminInvites', emailKey));
          if (inviteSnap.exists() && (inviteSnap.data() as AdminInviteRecord).status === 'Pending') {
            showToast('Invite found! Enter your one-time access code to activate CRM access.', 'info');
            return false;
          }
        } catch {
          // fall through to standard notice
        }
      }
      showToast('Signed in, but this Google account does not yet have an active broker invite.', 'info');
      return false;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in cancelled.';
      showToast(msg, 'error');
      return false;
    }
  }, [resolveAdminAccessForUser, showToast]);

  const recheckAdminAccess = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) {
      showToast('Sign in with Google first to check access.', 'info');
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

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    setUser(null);
    setIsAdmin(false);
    setAdminRole(null);
    setPendingInvite(null);
    setLastInviteStatus('None');
    // Clear sensitive CRM records from memory on sign-out
    setEnquiries([]);
    setLeads([]);
    setSiteVisits([]);
    setAdminUsers([]);
    setAdminInvites([]);
    showToast('Signed out of Agency CRM.', 'info');
    navigate('/admin/login');
  }, [navigate, showToast]);

  // Explicit admin starter seed action (idempotent: only creates missing documents so existing edits & immutable createdAt/createdBy are preserved)
  const seedStarterData = useCallback(async () => {
    const uid = auth.currentUser?.uid;
    if (!uid || !isAdmin) {
      showToast('Admin authentication required to sync starter data.', 'error');
      return;
    }
    try {
      const [propsSnap, testSnap, enqSnap, leadsSnap, visitsSnap, agentsSnap, settingsSnap] =
        await Promise.all([
          getDocs(query(collection(db, 'properties'), limit(100))),
          getDocs(query(collection(db, 'testimonials'), limit(100))),
          getDocs(query(collection(db, 'enquiries'), limit(100))),
          getDocs(query(collection(db, 'leads'), limit(100))),
          getDocs(query(collection(db, 'siteVisits'), limit(100))),
          getDocs(query(collection(db, 'agents'), limit(100))),
          getDoc(doc(db, 'siteSettings', 'brand')),
        ]);

      const existingPropIds = new Set(propsSnap.docs.map((d) => d.id));
      const existingTestIds = new Set(testSnap.docs.map((d) => d.id));
      const existingEnqIds = new Set(enqSnap.docs.map((d) => d.id));
      const existingLeadIds = new Set(leadsSnap.docs.map((d) => d.id));
      const existingVisitIds = new Set(visitsSnap.docs.map((d) => d.id));
      const existingAgentIds = new Set(agentsSnap.docs.map((d) => d.id));

      const batch = writeBatch(db);
      let writeCount = 0;

      const queueCreate = (
        collectionName: string,
        id: string,
        data: Record<string, unknown>,
        includeCreatedBy: boolean
      ) => {
        const clean = prepareDocForCreate(data, uid, includeCreatedBy);
        batch.set(doc(db, collectionName, id), {
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        writeCount += 1;
      };

      for (const p of INITIAL_PROPERTIES) {
        if (!existingPropIds.has(p.id)) {
          queueCreate('properties', p.id, p as unknown as Record<string, unknown>, true);
        }
      }
      for (const t of INITIAL_TESTIMONIALS) {
        if (!existingTestIds.has(t.id)) {
          queueCreate('testimonials', t.id, t as unknown as Record<string, unknown>, true);
        }
      }
      for (const e of INITIAL_ENQUIRIES) {
        if (!existingEnqIds.has(e.id)) {
          queueCreate('enquiries', e.id, e as unknown as Record<string, unknown>, false);
        }
      }
      for (const l of INITIAL_LEADS) {
        if (!existingLeadIds.has(l.id)) {
          queueCreate('leads', l.id, l as unknown as Record<string, unknown>, true);
        }
      }
      for (const v of INITIAL_VISITS) {
        if (!existingVisitIds.has(v.id)) {
          queueCreate('siteVisits', v.id, v as unknown as Record<string, unknown>, true);
        }
      }
      for (const a of INITIAL_AGENTS) {
        if (!existingAgentIds.has(a.id)) {
          queueCreate('agents', a.id, a as unknown as Record<string, unknown>, true);
        }
      }
      if (!settingsSnap.exists()) {
        batch.set(doc(db, 'siteSettings', 'brand'), {
          ...stripUndefined(DEFAULT_SITE_SETTINGS as unknown as Record<string, unknown>),
          updatedBy: uid,
          updatedAt: serverTimestamp(),
        });
        writeCount += 1;
      }

      if (writeCount > 0) {
        await batch.commit();
        showToast(
          writeCount === 1
            ? 'Synced 1 missing starter record to Firestore.'
            : `Synced ${writeCount} missing starter records to Firestore.`
        );
      } else {
        showToast('Starter agency database is already synced to Firestore.', 'info');
      }

      setHasFirestoreSeeded(true);
      setDataSource('firestore');
      await refreshAdminData();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'seed_batch');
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
        await setDoc(doc(db, 'enquiries', id), {
          ...cleanPayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setEnquiries((prev) => [{ id, ...cleanPayload, receivedLabel: 'Just now' }, ...prev]);
        if (cleanPayload.purpose.toLowerCase().includes('brokerage registration')) {
          showToast('Broker access request sent to the Principal Broker for approval.');
        } else {
          showToast('Thank you! Our advisor will reach out within 15 minutes.');
        }
        return id;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `enquiries/${id}`);
      }
    },
    [showToast]
  );

  // Helper: update existing Firestore doc, or create it cleanly if it only existed in starter fallback state
  const upsertAdminDoc = useCallback(
    async (
      collectionName: string,
      id: string,
      fullRecord: Record<string, unknown>,
      partialUpdates: Record<string, unknown>,
      includeCreatedBy = true
    ): Promise<'created' | 'updated'> => {
      const uid = auth.currentUser?.uid;
      if (!uid || !isAdmin) throw new Error('Admin authentication required.');
      const docRef = doc(db, collectionName, id);
      const existingSnap = await getDoc(docRef);
      if (existingSnap.exists()) {
        await updateDoc(docRef, {
          ...prepareDocForUpdate(partialUpdates),
          updatedAt: serverTimestamp(),
        });
        return 'updated';
      }
      const cleanFull = prepareDocForCreate(
        { ...fullRecord, ...partialUpdates },
        uid,
        includeCreatedBy
      );
      await setDoc(docRef, {
        ...cleanFull,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return 'created';
    },
    [isAdmin]
  );

  // Admin: save/update property
  const saveProperty = useCallback<AppContextValue['saveProperty']>(
    async (payload, existingId) => {
      const uid = auth.currentUser?.uid;
      if (!uid || !isAdmin) throw new Error('Admin authentication required.');
      const id = existingId || safeId('prop');
      try {
        if (existingId) {
          const cleanPayload = stripUndefined(payload as unknown as Record<string, unknown>);
          await upsertAdminDoc('properties', id, cleanPayload, cleanPayload, true);
          setProperties((prev) =>
            prev.map((p) => (p.id === id ? { ...p, ...payload, updatedLabel: 'Just now' } : p))
          );
          showToast('Listing updated successfully.');
        } else {
          await setDoc(doc(db, 'properties', id), {
            ...stripUndefined(payload as unknown as Record<string, unknown>),
            createdBy: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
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
        handleFirestoreError(
          error,
          existingId ? OperationType.UPDATE : OperationType.CREATE,
          `properties/${id}`
        );
      }
    },
    [isAdmin, showToast, upsertAdminDoc]
  );

  const updatePropertyStatus = useCallback(
    async (id: string, status: ListingStatus) => {
      if (!isAdmin) return;
      const current = properties.find((p) => p.id === id);
      try {
        await upsertAdminDoc(
          'properties',
          id,
          (current || {}) as unknown as Record<string, unknown>,
          { status },
          true
        );
        setProperties((prev) =>
          prev.map((p) => (p.id === id ? { ...p, status, updatedLabel: 'Just now' } : p))
        );
        showToast(`Property marked as ${status}.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `properties/${id}`);
      }
    },
    [isAdmin, properties, showToast, upsertAdminDoc]
  );

  const deleteProperty = useCallback(
    async (id: string) => {
      if (!isAdmin) return;
      try {
        await deleteDoc(doc(db, 'properties', id));
        setProperties((prev) => prev.filter((p) => p.id !== id));
        showToast('Listing deleted.');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `properties/${id}`);
      }
    },
    [isAdmin, showToast]
  );

  const bulkUpdateProperties = useCallback(
    async (ids: string[], status: ListingStatus) => {
      const uid = auth.currentUser?.uid;
      if (!uid || !isAdmin || ids.length === 0) return;
      try {
        const snaps = await Promise.all(ids.map((id) => getDoc(doc(db, 'properties', id))));
        const batch = writeBatch(db);
        ids.forEach((id, idx) => {
          const docRef = doc(db, 'properties', id);
          if (snaps[idx].exists()) {
            batch.update(docRef, { status, updatedAt: serverTimestamp() });
          } else {
            const current = properties.find((p) => p.id === id);
            if (current) {
              const clean = stripUndefined({
                ...(current as unknown as Record<string, unknown>),
                status,
              });
              delete clean.createdAt;
              delete clean.updatedAt;
              batch.set(docRef, {
                ...clean,
                createdBy: uid,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          }
        });
        await batch.commit();
        setProperties((prev) =>
          prev.map((p) => (ids.includes(p.id) ? { ...p, status, updatedLabel: 'Just now' } : p))
        );
        showToast(`Updated ${ids.length} properties to ${status}.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, 'properties_bulk');
      }
    },
    [isAdmin, properties, showToast]
  );

  const bulkDeleteProperties = useCallback(
    async (ids: string[]) => {
      if (!isAdmin || ids.length === 0) return;
      try {
        const batch = writeBatch(db);
        for (const id of ids) {
          batch.delete(doc(db, 'properties', id));
        }
        await batch.commit();
        setProperties((prev) => prev.filter((p) => !ids.includes(p.id)));
        showToast(`Deleted ${ids.length} properties.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, 'properties_bulk');
      }
    },
    [isAdmin, showToast]
  );

  // Admin: leads
  const createLead = useCallback<AppContextValue['createLead']>(
    async (payload) => {
      const uid = auth.currentUser?.uid;
      if (!uid || !isAdmin) throw new Error('Admin authentication required.');
      const id = safeId('lead');
      try {
        await setDoc(doc(db, 'leads', id), {
          ...stripUndefined(payload as unknown as Record<string, unknown>),
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setLeads((prev) => [{ id, ...payload, createdBy: uid }, ...prev]);
        showToast('New lead added to CRM pipeline.');
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `leads/${id}`);
      }
    },
    [isAdmin, showToast]
  );

  const updateLead = useCallback(
    async (id: string, updates: Partial<LeadRecord>) => {
      if (!isAdmin) return;
      const current = leads.find((l) => l.id === id);
      try {
        await upsertAdminDoc(
          'leads',
          id,
          (current || {}) as unknown as Record<string, unknown>,
          updates as Record<string, unknown>,
          true
        );
        setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...updates } : l)));
        showToast('Lead updated.');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `leads/${id}`);
      }
    },
    [isAdmin, leads, showToast, upsertAdminDoc]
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
        await upsertAdminDoc(
          'enquiries',
          id,
          (current || {}) as unknown as Record<string, unknown>,
          { status },
          false
        );
        setEnquiries((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
        showToast(`Enquiry marked as ${status}.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `enquiries/${id}`);
      }
    },
    [enquiries, isAdmin, showToast, upsertAdminDoc]
  );

  const createSiteVisit = useCallback<AppContextValue['createSiteVisit']>(
    async (payload) => {
      const uid = auth.currentUser?.uid;
      if (!uid || !isAdmin) throw new Error('Admin authentication required.');
      const id = safeId('visit');
      try {
        await setDoc(doc(db, 'siteVisits', id), {
          ...stripUndefined(payload as unknown as Record<string, unknown>),
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setSiteVisits((prev) => [{ id, ...payload, createdBy: uid }, ...prev]);
        showToast('Site visit scheduled.');
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `siteVisits/${id}`);
      }
    },
    [isAdmin, showToast]
  );

  const updateSiteVisitStatus = useCallback(
    async (id: string, status: VisitStatus) => {
      if (!isAdmin) return;
      const current = siteVisits.find((v) => v.id === id);
      try {
        await upsertAdminDoc(
          'siteVisits',
          id,
          (current || {}) as unknown as Record<string, unknown>,
          { status },
          true
        );
        setSiteVisits((prev) => prev.map((v) => (v.id === id ? { ...v, status } : v)));
        showToast(`Visit status updated to ${status}.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `siteVisits/${id}`);
      }
    },
    [isAdmin, showToast, siteVisits, upsertAdminDoc]
  );

  // Admin: agents
  const createAgent = useCallback<AppContextValue['createAgent']>(
    async (payload) => {
      const uid = auth.currentUser?.uid;
      if (!uid || !isAdmin) throw new Error('Admin authentication required.');
      const id = safeId('agent');
      try {
        await setDoc(doc(db, 'agents', id), {
          ...stripUndefined(payload as unknown as Record<string, unknown>),
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setAgents((prev) => [{ id, ...payload, createdBy: uid }, ...prev]);
        showToast('Advisor added to team roster.');
        return id;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `agents/${id}`);
      }
    },
    [isAdmin, showToast]
  );

  const updateAgent = useCallback(
    async (id: string, updates: Partial<AgentRecord>) => {
      if (!isAdmin) return;
      const current = agents.find((a) => a.id === id);
      try {
        await upsertAdminDoc(
          'agents',
          id,
          (current || {}) as unknown as Record<string, unknown>,
          updates as Record<string, unknown>,
          true
        );
        setAgents((prev) => prev.map((a) => (a.id === id ? { ...a, ...updates } : a)));
        showToast('Advisor settings updated.');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `agents/${id}`);
      }
    },
    [agents, isAdmin, showToast, upsertAdminDoc]
  );

  const createBrokerInvite = useCallback<AppContextValue['createBrokerInvite']>(
    async ({ name, email, role, accessRole, agentId }) => {
      const uid = auth.currentUser?.uid;
      if (!uid || !isAdmin) throw new Error('Admin authentication required.');
      const emailKey = email.trim().toLowerCase();
      const inviteCode = generateInviteCode();
      const docRef = doc(db, 'adminInvites', emailKey);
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
        const existingSnap = await getDoc(docRef);
        if (existingSnap.exists()) {
          await updateDoc(docRef, {
            name: record.name,
            role: record.role,
            accessRole: record.accessRole,
            inviteCode,
            ...(agentId ? { agentId } : {}),
            status: 'Pending',
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(docRef, {
            ...record,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        setAdminInvites((prev) => [record, ...prev.filter((i) => i.email !== emailKey)]);
        showToast(`Invite code generated for ${emailKey}.`);
        return record;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `adminInvites/${emailKey}`);
      }
    },
    [isAdmin, showToast]
  );

  const regenerateInviteCode = useCallback(
    async (email: string) => {
      const uid = auth.currentUser?.uid;
      if (!uid || !isAdmin) throw new Error('Admin authentication required.');
      const emailKey = email.trim().toLowerCase();
      const nextCode = generateInviteCode();
      try {
        await updateDoc(doc(db, 'adminInvites', emailKey), {
          inviteCode: nextCode,
          status: 'Pending',
          updatedAt: serverTimestamp(),
        });
        setAdminInvites((prev) =>
          prev.map((i) =>
            i.email === emailKey ? { ...i, inviteCode: nextCode, status: 'Pending' } : i
          )
        );
        showToast(`New invite code generated for ${emailKey}.`);
        return nextCode;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `adminInvites/${emailKey}`);
      }
    },
    [isAdmin, showToast]
  );

  const revokeBrokerInvite = useCallback(
    async (email: string) => {
      if (!isAdmin) return;
      const emailKey = email.trim().toLowerCase();
      try {
        await updateDoc(doc(db, 'adminInvites', emailKey), {
          status: 'Revoked',
          updatedAt: serverTimestamp(),
        });
        setAdminInvites((prev) =>
          prev.map((i) => (i.email === emailKey ? { ...i, status: 'Revoked' } : i))
        );
        showToast(`Invite revoked for ${emailKey}.`, 'info');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `adminInvites/${emailKey}`);
      }
    },
    [isAdmin, showToast]
  );

  const revokeAdminAccess = useCallback(
    async (targetUid: string, email?: string) => {
      if (!isAdmin) return;
      try {
        await deleteDoc(doc(db, 'admins', targetUid));
        setAdminUsers((prev) => prev.filter((a) => a.uid !== targetUid));
        if (email) {
          const emailKey = email.trim().toLowerCase();
          const invRef = doc(db, 'adminInvites', emailKey);
          const invSnap = await getDoc(invRef);
          if (invSnap.exists()) {
            await updateDoc(invRef, { status: 'Revoked', updatedAt: serverTimestamp() });
            setAdminInvites((prev) =>
              prev.map((i) => (i.email === emailKey ? { ...i, status: 'Revoked' } : i))
            );
          }
        }
        showToast('Console access revoked.', 'info');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `admins/${targetUid}`);
      }
    },
    [isAdmin, showToast]
  );

  const acceptBrokerInvite = useCallback(
    async (code: string) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.email || !currentUser.emailVerified) {
        showToast('Please sign in with your verified Google account first.', 'error');
        return false;
      }
      const emailKey = currentUser.email.trim().toLowerCase();
      const normalizedCode = code.trim().toUpperCase();
      try {
        const inviteRef = doc(db, 'adminInvites', emailKey);
        const inviteSnap = await getDoc(inviteRef);
        if (!inviteSnap.exists()) {
          showToast('No pending invitation found for this Google email.', 'error');
          setPendingInvite(null);
          return false;
        }
        const inviteData = inviteSnap.data() as AdminInviteRecord;
        if (inviteData.status !== 'Pending') {
          showToast(`This invitation is ${inviteData.status.toLowerCase()}.`, 'error');
          setPendingInvite(null);
          return false;
        }
        if (inviteData.inviteCode.trim().toUpperCase() !== normalizedCode) {
          showToast('Incorrect access code. Please check with your Principal Broker.', 'error');
          return false;
        }
        const batch = writeBatch(db);
        batch.set(doc(db, 'admins', currentUser.uid), {
          email: emailKey,
          role: inviteData.accessRole,
          addedBy: inviteData.invitedBy,
          createdAt: serverTimestamp(),
        });
        batch.update(inviteRef, {
          status: 'Accepted',
          acceptedBy: currentUser.uid,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        setPendingInvite(null);
        setIsAdmin(true);
        setAdminRole(inviteData.accessRole);
        setLastInviteStatus('Accepted');
        showToast(`Welcome aboard, ${inviteData.name}! Console access activated.`);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `admins/${currentUser.uid}`);
      }
    },
    [showToast]
  );

  // Admin: testimonials
  const createTestimonial = useCallback<AppContextValue['createTestimonial']>(
    async (payload) => {
      const uid = auth.currentUser?.uid;
      if (!uid || !isAdmin) throw new Error('Admin authentication required.');
      const id = safeId('test');
      try {
        await setDoc(doc(db, 'testimonials', id), {
          ...stripUndefined(payload as unknown as Record<string, unknown>),
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setTestimonials((prev) => [{ id, ...payload, createdBy: uid }, ...prev]);
        showToast('Client testimonial added.');
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `testimonials/${id}`);
      }
    },
    [isAdmin, showToast]
  );

  const updateTestimonialStatus = useCallback(
    async (id: string, status: TestimonialStatus) => {
      if (!isAdmin) return;
      const current = testimonials.find((t) => t.id === id);
      try {
        await upsertAdminDoc(
          'testimonials',
          id,
          (current || {}) as unknown as Record<string, unknown>,
          { status },
          true
        );
        setTestimonials((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
        showToast(`Testimonial marked as ${status}.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `testimonials/${id}`);
      }
    },
    [isAdmin, showToast, testimonials, upsertAdminDoc]
  );

  const deleteTestimonial = useCallback(
    async (id: string) => {
      if (!isAdmin) return;
      try {
        await deleteDoc(doc(db, 'testimonials', id));
        setTestimonials((prev) => prev.filter((t) => t.id !== id));
        showToast('Testimonial removed.');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `testimonials/${id}`);
      }
    },
    [isAdmin, showToast]
  );

  // Admin: brand & website settings
  const saveSettings = useCallback(
    async (updates: SiteSettings) => {
      const uid = auth.currentUser?.uid;
      if (!uid || !isAdmin) throw new Error('Admin authentication required.');
      try {
        await setDoc(doc(db, 'siteSettings', 'brand'), {
          ...stripUndefined(updates as unknown as Record<string, unknown>),
          updatedBy: uid,
          updatedAt: serverTimestamp(),
        });
        setSettings(updates);
        applyBrandCssVariables(updates);
        showToast('Brand configuration published across website & CRM.');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'siteSettings/brand');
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
        await upsertAdminDoc(
          'leads',
          id,
          current as unknown as Record<string, unknown>,
          updates as Record<string, unknown>,
          true
        );
        setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...updates } : l)));

        // Sync linked enquiry status when closing or reopening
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
            await upsertAdminDoc(
              'enquiries',
              linkedEnquiry.id,
              linkedEnquiry as unknown as Record<string, unknown>,
              { status: nextEnqStatus },
              false
            );
            setEnquiries((prev) =>
              prev.map((e) => (e.id === linkedEnquiry.id ? { ...e, status: nextEnqStatus! } : e))
            );
          }
        }

        // Optionally sync linked property status on Negotiation or Conversion
        if (options?.syncPropertyStatus) {
          const linkedProperty = findMatchingProperty(properties, {
            propertyId: options.propertyId,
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
              await upsertAdminDoc(
                'properties',
                linkedProperty.id,
                linkedProperty as unknown as Record<string, unknown>,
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
        handleFirestoreError(error, OperationType.UPDATE, `leads/${id}`);
      }
    },
    [actorLabel, enquiries, isAdmin, leads, properties, showToast, upsertAdminDoc]
  );

  const promoteEnquiryToLead = useCallback<AppContextValue['promoteEnquiryToLead']>(
    async (enquiryId) => {
      const uid = auth.currentUser?.uid;
      if (!uid || !isAdmin) return null;
      const enquiry = enquiries.find((e) => e.id === enquiryId);
      if (!enquiry) return null;

      // Avoid duplicates if the prospect is already in the Leads Pipeline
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

      const id = safeId('lead');
      const codePrefix = enquiry.propertyCode ? `[${enquiry.propertyCode}] ` : '';
      const rawNotes = `${codePrefix}Enquiry: ${enquiry.propertyTitle}${
        enquiry.message ? `\n${enquiry.message}` : ''
      }`;
      const seededNotes = appendStageLogNote(rawNotes, 'Enquiry', 'Contacted', actorLabel, `From ${enquiry.source}`);
      const newLead: Omit<LeadRecord, 'id' | 'createdAt' | 'updatedAt'> = {
        name: enquiry.name.slice(0, 120),
        phone: (enquiry.phone || '').slice(0, 40),
        email: (enquiry.email || '').slice(0, 160),
        purpose: normalizeLeadPurpose(enquiry.purpose),
        configuration: 'Standard',
        locality: (enquiry.locality || 'Vashi').slice(0, 120),
        budget: (enquiry.budget || 'On Request').slice(0, 60),
        source: enquiry.source.slice(0, 60),
        agentName: assignedAgent.slice(0, 80),
        stage: 'Contacted',
        highlightTag: enquiry.propertyCode ? enquiry.propertyCode.slice(0, 60) : 'From Enquiry',
        nextFollowUp: 'Today, qualify budget',
        notes: seededNotes.slice(0, MAX_NOTES_LENGTH),
        createdBy: uid,
      };

      try {
        await setDoc(doc(db, 'leads', id), {
          ...stripUndefined(newLead as unknown as Record<string, unknown>),
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        const fullLead: LeadRecord = { id, ...newLead };
        setLeads((prev) => [fullLead, ...prev]);

        if (enquiry.status === 'New') {
          await upsertAdminDoc(
            'enquiries',
            enquiry.id,
            enquiry as unknown as Record<string, unknown>,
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
        handleFirestoreError(error, OperationType.CREATE, `leads/${id}`);
      }
    },
    [actorLabel, agents, enquiries, isAdmin, leads, showToast, upsertAdminDoc]
  );

  const scheduleVisitWithSync = useCallback<AppContextValue['scheduleVisitWithSync']>(
    async (payload, options) => {
      const uid = auth.currentUser?.uid;
      if (!uid || !isAdmin) throw new Error('Admin authentication required.');
      const visitId = safeId('visit');

      try {
        await setDoc(doc(db, 'siteVisits', visitId), {
          ...stripUndefined(payload as unknown as Record<string, unknown>),
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setSiteVisits((prev) => [{ id: visitId, ...payload, createdBy: uid }, ...prev]);

        // Update linked enquiry to Visit Scheduled
        const enquiry =
          (options?.enquiryId ? enquiries.find((e) => e.id === options.enquiryId) : undefined) ||
          findMatchingEnquiry(enquiries, {
            phone: payload.prospectPhone,
            name: payload.prospectName,
          });
        if (enquiry && enquiry.status !== 'Converted' && enquiry.status !== 'Visit Scheduled') {
          await upsertAdminDoc(
            'enquiries',
            enquiry.id,
            enquiry as unknown as Record<string, unknown>,
            { status: 'Visit Scheduled' },
            false
          );
          setEnquiries((prev) =>
            prev.map((e) => (e.id === enquiry.id ? { ...e, status: 'Visit Scheduled' } : e))
          );
        }

        // Advance linked lead to Site Visit (or create it directly at Site Visit if missing)
        const existingLead =
          (options?.leadId ? leads.find((l) => l.id === options.leadId) : undefined) ||
          findMatchingLead(leads, {
            phone: payload.prospectPhone,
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
          await upsertAdminDoc(
            'leads',
            existingLead.id,
            existingLead as unknown as Record<string, unknown>,
            leadUpdates as Record<string, unknown>,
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
            purpose: prop ? normalizeLeadPurpose(prop.purpose) : 'Buy',
            configuration: prop?.configuration || 'Standard',
            locality: (payload.locality || prop?.locality || 'Vashi').slice(0, 120),
            budget: prop?.priceDisplay || 'On Request',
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
          await setDoc(doc(db, 'leads', newLeadId), {
            ...stripUndefined(createdLead as unknown as Record<string, unknown>),
            createdBy: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setLeads((prev) => [{ id: newLeadId, ...createdLead }, ...prev]);
        }

        showToast(`Site visit booked & pipeline synced to Site Visit.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `siteVisits/${visitId}`);
      }
    },
    [actorLabel, enquiries, isAdmin, leads, properties, showToast, upsertAdminDoc]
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
        await upsertAdminDoc(
          'siteVisits',
          visit.id,
          visit as unknown as Record<string, unknown>,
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
          await upsertAdminDoc(
            'leads',
            matchedLead.id,
            matchedLead as unknown as Record<string, unknown>,
            updates as Record<string, unknown>,
            true
          );
          setLeads((prev) =>
            prev.map((l) => (l.id === matchedLead.id ? { ...l, ...updates } : l))
          );

          if (canAdvance && visit.propertyId) {
            const prop = properties.find((p) => p.id === visit.propertyId);
            if (prop && prop.status === 'Published') {
              await upsertAdminDoc(
                'properties',
                prop.id,
                prop as unknown as Record<string, unknown>,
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
        handleFirestoreError(error, OperationType.UPDATE, `siteVisits/${visitId}`);
      }
    },
    [actorLabel, isAdmin, leads, properties, showToast, siteVisits, upsertAdminDoc]
  );

  const approveBrokerAccessRequest = useCallback<AppContextValue['approveBrokerAccessRequest']>(
    async (enquiryId, role = 'Senior Advisor', accessRole = 'Admin') => {
      if (!isAdmin) return null;
      const enquiry = enquiries.find((e) => e.id === enquiryId);
      if (!enquiry || !enquiry.email) {
        showToast('A valid Google email is required to issue an invite.', 'error');
        return null;
      }

      const emailKey = enquiry.email.trim().toLowerCase();
      // Reuse existing advisor row if this email is already in the team roster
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

      await upsertAdminDoc(
        'enquiries',
        enquiry.id,
        enquiry as unknown as Record<string, unknown>,
        { status: 'Converted' },
        false
      );
      setEnquiries((prev) =>
        prev.map((e) => (e.id === enquiry.id ? { ...e, status: 'Converted' } : e))
      );

      return invite;
    },
    [agents, createAgent, createBrokerInvite, enquiries, isAdmin, showToast, upsertAdminDoc]
  );

  const declineBrokerAccessRequest = useCallback<AppContextValue['declineBrokerAccessRequest']>(
    async (enquiryId) => {
      if (!isAdmin) return;
      const enquiry = enquiries.find((e) => e.id === enquiryId);
      if (!enquiry) return;
      try {
        await upsertAdminDoc(
          'enquiries',
          enquiry.id,
          enquiry as unknown as Record<string, unknown>,
          { status: 'Closed' },
          false
        );
        setEnquiries((prev) =>
          prev.map((e) => (e.id === enquiry.id ? { ...e, status: 'Closed' } : e))
        );
        showToast(`Declined access request from ${enquiry.name}.`, 'info');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `enquiries/${enquiry.id}`);
      }
    },
    [enquiries, isAdmin, showToast, upsertAdminDoc]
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
    signInWithGoogle,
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
    hasFirestoreSeeded,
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
