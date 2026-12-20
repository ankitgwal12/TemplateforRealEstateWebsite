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
import {
  DEFAULT_SITE_SETTINGS,
  INITIAL_AGENTS,
  INITIAL_ENQUIRIES,
  INITIAL_LEADS,
  INITIAL_PROPERTIES,
  INITIAL_TESTIMONIALS,
  INITIAL_VISITS,
} from '../data/seedData';
import {
  AgentRecord,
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
  checkingAdmin: boolean;
  signInWithGoogle: () => Promise<boolean>;
  signOut: () => Promise<void>;

  properties: PropertyRecord[];
  publishedProperties: PropertyRecord[];
  testimonials: TestimonialRecord[];
  publishedTestimonials: TestimonialRecord[];
  enquiries: EnquiryRecord[];
  leads: LeadRecord[];
  siteVisits: SiteVisitRecord[];
  agents: AgentRecord[];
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
  }) => Promise<void>;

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

  updateEnquiryStatus: (id: string, status: EnquiryStatus) => Promise<void>;
  createSiteVisit: (
    payload: Omit<SiteVisitRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  updateSiteVisitStatus: (id: string, status: VisitStatus) => Promise<void>;

  createAgent: (
    payload: Omit<AgentRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  updateAgent: (id: string, updates: Partial<AgentRecord>) => Promise<void>;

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

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<string>(() => readHashRoute());
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);

  const [properties, setProperties] = useState<PropertyRecord[]>(INITIAL_PROPERTIES);
  const [testimonials, setTestimonials] = useState<TestimonialRecord[]>(INITIAL_TESTIMONIALS);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>(INITIAL_ENQUIRIES);
  const [leads, setLeads] = useState<LeadRecord[]>(INITIAL_LEADS);
  const [siteVisits, setSiteVisits] = useState<SiteVisitRecord[]>(INITIAL_VISITS);
  const [agents, setAgents] = useState<AgentRecord[]>(INITIAL_AGENTS);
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
        const list = propsSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PropertyRecord, 'id'>),
        }));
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

  // Auth listener & admin role check
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      setCheckingAdmin(true);
      const isBootstrapped =
        nextUser.emailVerified &&
        nextUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

      if (isBootstrapped) {
        setIsAdmin(true);
        setCheckingAdmin(false);
        setAuthReady(true);
        return;
      }

      try {
        const adminDoc = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsAdmin(adminDoc.exists());
      } catch {
        setIsAdmin(false);
      } finally {
        setCheckingAdmin(false);
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, []);

  const refreshAdminData = useCallback(async () => {
    if (!auth.currentUser || !isAdmin) return;
    setAdminLoading(true);
    try {
      const [propsSnap, enqSnap, leadsSnap, visitsSnap, agentsSnap, testSnap, settingsSnap] =
        await Promise.all([
          getDocs(query(collection(db, 'properties'), limit(100))),
          getDocs(query(collection(db, 'enquiries'), limit(100))),
          getDocs(query(collection(db, 'leads'), limit(100))),
          getDocs(query(collection(db, 'siteVisits'), limit(100))),
          getDocs(query(collection(db, 'agents'), limit(50))),
          getDocs(query(collection(db, 'testimonials'), limit(50))),
          getDoc(doc(db, 'siteSettings', 'brand')),
        ]);

      const anySeeded =
        !propsSnap.empty ||
        !enqSnap.empty ||
        !leadsSnap.empty ||
        !visitsSnap.empty ||
        !agentsSnap.empty ||
        !testSnap.empty ||
        settingsSnap.exists();

      setHasFirestoreSeeded(anySeeded);

      if (anySeeded) {
        setDataSource('firestore');
        if (!propsSnap.empty) {
          setProperties(
            propsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PropertyRecord, 'id'>) }))
          );
        }
        if (!enqSnap.empty) {
          setEnquiries(
            enqSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EnquiryRecord, 'id'>) }))
          );
        } else {
          setEnquiries([]);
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
      const isBootstrapped =
        signedIn.emailVerified &&
        signedIn.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
      if (isBootstrapped) {
        setIsAdmin(true);
        showToast(`Welcome back, ${signedIn.displayName || 'Advisor'}.`);
        return true;
      }
      const adminSnap = await getDoc(doc(db, 'admins', signedIn.uid));
      if (adminSnap.exists()) {
        setIsAdmin(true);
        showToast(`Welcome back, ${signedIn.displayName || 'Advisor'}.`);
        return true;
      }
      setIsAdmin(false);
      showToast('Signed in, but this account does not yet have admin CRM access.', 'info');
      return false;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in cancelled.';
      showToast(msg, 'error');
      return false;
    }
  }, [showToast]);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    setIsAdmin(false);
    showToast('Signed out of Agency CRM.', 'info');
    navigate('/admin/login');
  }, [navigate, showToast]);

  // Explicit admin starter seed action
  const seedStarterData = useCallback(async () => {
    const uid = auth.currentUser?.uid;
    if (!uid || !isAdmin) {
      showToast('Admin authentication required to sync starter data.', 'error');
      return;
    }
    try {
      const batch = writeBatch(db);
      for (const p of INITIAL_PROPERTIES) {
        const { id, ...rest } = p;
        batch.set(doc(db, 'properties', id), {
          ...rest,
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const t of INITIAL_TESTIMONIALS) {
        const { id, ...rest } = t;
        batch.set(doc(db, 'testimonials', id), {
          ...rest,
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const e of INITIAL_ENQUIRIES) {
        const { id, ...rest } = e;
        batch.set(doc(db, 'enquiries', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const l of INITIAL_LEADS) {
        const { id, ...rest } = l;
        batch.set(doc(db, 'leads', id), {
          ...rest,
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const v of INITIAL_VISITS) {
        const { id, ...rest } = v;
        batch.set(doc(db, 'siteVisits', id), {
          ...rest,
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const a of INITIAL_AGENTS) {
        const { id, ...rest } = a;
        batch.set(doc(db, 'agents', id), {
          ...rest,
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      batch.set(doc(db, 'siteSettings', 'brand'), {
        ...DEFAULT_SITE_SETTINGS,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setHasFirestoreSeeded(true);
      setDataSource('firestore');
      showToast('Starter agency database synced to Firestore.');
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
        showToast('Thank you! Our advisor will reach out within 15 minutes.');
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `enquiries/${id}`);
      }
    },
    [showToast]
  );

  // Admin: save/update property
  const saveProperty = useCallback<AppContextValue['saveProperty']>(
    async (payload, existingId) => {
      const uid = auth.currentUser?.uid;
      if (!uid || !isAdmin) throw new Error('Admin authentication required.');
      const id = existingId || safeId('prop');
      const docRef = doc(db, 'properties', id);
      try {
        if (existingId) {
          await updateDoc(docRef, {
            ...payload,
            updatedAt: serverTimestamp(),
          });
          setProperties((prev) =>
            prev.map((p) => (p.id === id ? { ...p, ...payload, updatedLabel: 'Just now' } : p))
          );
          showToast('Listing updated successfully.');
        } else {
          await setDoc(docRef, {
            ...payload,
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
    [isAdmin, showToast]
  );

  const updatePropertyStatus = useCallback(
    async (id: string, status: ListingStatus) => {
      if (!isAdmin) return;
      try {
        await updateDoc(doc(db, 'properties', id), { status, updatedAt: serverTimestamp() });
        setProperties((prev) =>
          prev.map((p) => (p.id === id ? { ...p, status, updatedLabel: 'Just now' } : p))
        );
        showToast(`Property marked as ${status}.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `properties/${id}`);
      }
    },
    [isAdmin, showToast]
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
      if (!isAdmin || ids.length === 0) return;
      try {
        const batch = writeBatch(db);
        for (const id of ids) {
          batch.update(doc(db, 'properties', id), { status, updatedAt: serverTimestamp() });
        }
        await batch.commit();
        setProperties((prev) =>
          prev.map((p) => (ids.includes(p.id) ? { ...p, status, updatedLabel: 'Just now' } : p))
        );
        showToast(`Updated ${ids.length} properties to ${status}.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, 'properties_bulk');
      }
    },
    [isAdmin, showToast]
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
          ...payload,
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
      try {
        await updateDoc(doc(db, 'leads', id), { ...updates, updatedAt: serverTimestamp() });
        setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...updates } : l)));
        showToast('Lead updated.');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `leads/${id}`);
      }
    },
    [isAdmin, showToast]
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
      try {
        await updateDoc(doc(db, 'enquiries', id), { status, updatedAt: serverTimestamp() });
        setEnquiries((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
        showToast(`Enquiry marked as ${status}.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `enquiries/${id}`);
      }
    },
    [isAdmin, showToast]
  );

  const createSiteVisit = useCallback<AppContextValue['createSiteVisit']>(
    async (payload) => {
      const uid = auth.currentUser?.uid;
      if (!uid || !isAdmin) throw new Error('Admin authentication required.');
      const id = safeId('visit');
      try {
        await setDoc(doc(db, 'siteVisits', id), {
          ...payload,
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
      try {
        await updateDoc(doc(db, 'siteVisits', id), { status, updatedAt: serverTimestamp() });
        setSiteVisits((prev) => prev.map((v) => (v.id === id ? { ...v, status } : v)));
        showToast(`Visit status updated to ${status}.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `siteVisits/${id}`);
      }
    },
    [isAdmin, showToast]
  );

  // Admin: agents
  const createAgent = useCallback<AppContextValue['createAgent']>(
    async (payload) => {
      const uid = auth.currentUser?.uid;
      if (!uid || !isAdmin) throw new Error('Admin authentication required.');
      const id = safeId('agent');
      try {
        await setDoc(doc(db, 'agents', id), {
          ...payload,
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setAgents((prev) => [{ id, ...payload, createdBy: uid }, ...prev]);
        showToast('Advisor invite saved.');
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `agents/${id}`);
      }
    },
    [isAdmin, showToast]
  );

  const updateAgent = useCallback(
    async (id: string, updates: Partial<AgentRecord>) => {
      if (!isAdmin) return;
      try {
        await updateDoc(doc(db, 'agents', id), { ...updates, updatedAt: serverTimestamp() });
        setAgents((prev) => prev.map((a) => (a.id === id ? { ...a, ...updates } : a)));
        showToast('Advisor settings updated.');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `agents/${id}`);
      }
    },
    [isAdmin, showToast]
  );

  // Admin: testimonials
  const createTestimonial = useCallback<AppContextValue['createTestimonial']>(
    async (payload) => {
      const uid = auth.currentUser?.uid;
      if (!uid || !isAdmin) throw new Error('Admin authentication required.');
      const id = safeId('test');
      try {
        await setDoc(doc(db, 'testimonials', id), {
          ...payload,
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
      try {
        await updateDoc(doc(db, 'testimonials', id), { status, updatedAt: serverTimestamp() });
        setTestimonials((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
        showToast(`Testimonial marked as ${status}.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `testimonials/${id}`);
      }
    },
    [isAdmin, showToast]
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
          ...updates,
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
    checkingAdmin,
    signInWithGoogle,
    signOut,
    properties,
    publishedProperties,
    testimonials,
    publishedTestimonials,
    enquiries,
    leads,
    siteVisits,
    agents,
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
    updateEnquiryStatus,
    createSiteVisit,
    updateSiteVisitStatus,
    createAgent,
    updateAgent,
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
