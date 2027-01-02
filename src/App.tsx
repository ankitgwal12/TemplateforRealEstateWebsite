import React, { Suspense, lazy, useEffect, useState } from 'react';
import { MotionConfig, AnimatePresence, motion } from 'motion/react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomePage } from './pages/public/HomePage';
import { SmoothScroll } from './components/SmoothScroll';
import { RouteCurtain } from './components/RouteCurtain';

// Route-level code splitting keeps the initial luxury storefront fast while deferring CRM & Recharts
const SearchPage = lazy(() =>
  import('./pages/public/SearchPage').then((m) => ({ default: m.SearchPage }))
);
const PropertyDetailPage = lazy(() =>
  import('./pages/public/PropertyDetailPage').then((m) => ({ default: m.PropertyDetailPage }))
);
const AboutPage = lazy(() =>
  import('./pages/public/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import('./pages/public/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const LoginPage = lazy(() =>
  import('./pages/public/AuthPages').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/public/AuthPages').then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('./pages/public/AuthPages').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import('./pages/public/AuthPages').then((m) => ({ default: m.ResetPasswordPage }))
);
const CustomerDashboardPage = lazy(() =>
  import('./pages/public/CustomerDashboardPage').then((m) => ({
    default: m.CustomerDashboardPage,
  }))
);

const AdminLoginPage = lazy(() =>
  import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminPropertiesPage = lazy(() =>
  import('./pages/admin/AdminPropertiesPage').then((m) => ({ default: m.AdminPropertiesPage }))
);
const AddPropertyPage = lazy(() =>
  import('./pages/admin/AddPropertyPage').then((m) => ({ default: m.AddPropertyPage }))
);
const LeadsPipelinePage = lazy(() =>
  import('./pages/admin/LeadsPipelinePage').then((m) => ({ default: m.LeadsPipelinePage }))
);
const EnquiriesVisitsPage = lazy(() =>
  import('./pages/admin/EnquiriesVisitsPage').then((m) => ({ default: m.EnquiriesVisitsPage }))
);
const AgentsPage = lazy(() =>
  import('./pages/admin/AgentsPage').then((m) => ({ default: m.AgentsPage }))
);
const AnalyticsPage = lazy(() =>
  import('./pages/admin/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const WebsiteContentPage = lazy(() =>
  import('./pages/admin/WebsiteContentPage').then((m) => ({ default: m.WebsiteContentPage }))
);
const BrandSettingsPage = lazy(() =>
  import('./pages/admin/BrandSettingsPage').then((m) => ({ default: m.BrandSettingsPage }))
);
const AgreementsPage = lazy(() =>
  import('./pages/admin/AgreementsPage').then((m) => ({ default: m.AgreementsPage }))
);

const RouteFallback: React.FC<{ dark?: boolean }> = ({ dark = false }) => (
  <div
    className={`min-h-[60vh] w-full flex flex-col items-center justify-center gap-3 ${
      dark ? 'bg-[#171717] text-[#F7F5F0]/75' : 'bg-[#F7F5F0] text-[#77736D]'
    }`}
  >
    <div className="w-7 h-7 border-2 border-[#B99A68]/30 border-t-[#B99A68] rounded-full animate-spin" />
    <span className="text-[11px] font-medium tracking-[0.14em] uppercase">Loading View...</span>
  </div>
);

const ToastBanner: React.FC = () => {
  const { toast, dismissToast } = useApp();
  const isError = toast?.tone === 'error';
  const isInfo = toast?.tone === 'info';

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.text}
          role="status"
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.98 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className={`fixed bottom-5 right-5 z-[75] px-4 py-3 rounded-[4px] shadow-xl flex items-center gap-3 text-xs font-medium max-w-sm border ${
            isError
              ? 'bg-[#8C2525] text-white border-[#A62626]'
              : isInfo
              ? 'bg-[#171717] text-[#F7F5F0] border-[#B99A68]/35'
              : 'bg-[#171717] text-[#F7F5F0] border-[#B99A68]/55'
          }`}
        >
          <span
            className={`material-symbols-outlined text-[18px] shrink-0 ${
              isError ? 'text-[#FECACA]' : isInfo ? 'text-[#B99A68]' : 'text-[#6EE7B7]'
            }`}
          >
            {isError ? 'error' : isInfo ? 'info' : 'check_circle'}
          </span>
          <span className="flex-1 leading-snug">{toast.text}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="opacity-75 hover:opacity-100 cursor-pointer transition-opacity"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const RouterView: React.FC = () => {
  const { route } = useApp();
  const path = route.split('?')[0];
  const isDarkRoute = path === '/admin/login';

  const renderRoute = () => {
    if (path === '/' || path === '') return <HomePage />;
    if (path === '/properties') return <SearchPage />;
    if (path.startsWith('/properties/')) {
      const id = path.replace('/properties/', '').split('/')[0];
      return <PropertyDetailPage propertyId={id} />;
    }
    if (path === '/about') return <AboutPage />;
    if (path === '/contact') return <ContactPage />;
    if (path === '/login') return <LoginPage />;
    if (path === '/register') return <RegisterPage />;
    if (path === '/forgot-password') return <ForgotPasswordPage />;
    if (path === '/reset-password') return <ResetPasswordPage />;
    if (path === '/account') return <CustomerDashboardPage />;

    if (path === '/admin/login') return <AdminLoginPage />;
    if (path === '/admin') return <AdminDashboardPage />;
    if (path === '/admin/properties') return <AdminPropertiesPage />;
    if (path === '/admin/properties/new') return <AddPropertyPage />;
    if (path.startsWith('/admin/properties/') && path.endsWith('/edit')) {
      const id = path.replace('/admin/properties/', '').replace('/edit', '');
      return <AddPropertyPage editId={id} />;
    }
    if (path === '/admin/leads') return <LeadsPipelinePage />;
    if (path === '/admin/enquiries') return <EnquiriesVisitsPage />;
    if (path === '/admin/agents') return <AgentsPage />;
    if (path === '/admin/analytics') return <AnalyticsPage />;
    if (path === '/admin/content') return <WebsiteContentPage />;
    if (path === '/admin/settings') return <BrandSettingsPage />;
    if (path === '/admin/agreements') return <AgreementsPage />;

    return <HomePage />;
  };

  return (
    <SmoothScroll routeKey={path}>
      <Suspense fallback={<RouteFallback dark={isDarkRoute} />}>{renderRoute()}</Suspense>
    </SmoothScroll>
  );
};

const GlobalCurtain: React.FC = () => {
  const { route } = useApp();
  return <RouteCurtain routeKey={route.split('?')[0]} />;
};

const MapsQuotaBanner: React.FC = () => {
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  if (!quotaExceeded) return null;

  return (
    <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
      <span>
        Google Maps Platform quota reached. If you are the app owner, visit{' '}
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noopener noreferrer"
          className="underline font-semibold text-amber-950 hover:text-amber-800"
        >
          maps developer site
        </a>{' '}
        for instructions to update your account.
      </span>
    </div>
  );
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <AppProvider>
          <MapsQuotaBanner />
          <RouterView />
          <GlobalCurtain />
          <ToastBanner />
        </AppProvider>
      </ErrorBoundary>
    </MotionConfig>
  );
}
