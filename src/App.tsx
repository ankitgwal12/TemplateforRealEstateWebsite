import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomePage } from './pages/public/HomePage';
import { SearchPage } from './pages/public/SearchPage';
import { PropertyDetailPage } from './pages/public/PropertyDetailPage';
import { AboutPage } from './pages/public/AboutPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminPropertiesPage } from './pages/admin/AdminPropertiesPage';
import { AddPropertyPage } from './pages/admin/AddPropertyPage';
import { LeadsPipelinePage } from './pages/admin/LeadsPipelinePage';
import { EnquiriesVisitsPage } from './pages/admin/EnquiriesVisitsPage';
import { AgentsPage } from './pages/admin/AgentsPage';
import { AnalyticsPage } from './pages/admin/AnalyticsPage';
import { WebsiteContentPage } from './pages/admin/WebsiteContentPage';
import { BrandSettingsPage } from './pages/admin/BrandSettingsPage';

const ToastBanner: React.FC = () => {
  const { toast, dismissToast } = useApp();
  if (!toast) return null;
  const bg =
    toast.tone === 'error'
      ? 'bg-error text-on-error'
      : toast.tone === 'info'
      ? 'bg-inverse-surface text-inverse-on-surface'
      : 'bg-primary text-on-primary';

  return (
    <div
      role="status"
      className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 text-xs font-medium max-w-sm ${bg}`}
    >
      <span className="material-symbols-outlined text-[18px]">
        {toast.tone === 'error' ? 'error' : 'check_circle'}
      </span>
      <span className="flex-1">{toast.text}</span>
      <button type="button" onClick={dismissToast} aria-label="Dismiss" className="opacity-80 hover:opacity-100">
        <span className="material-symbols-outlined text-[16px]">close</span>
      </button>
    </div>
  );
};

const RouterView: React.FC = () => {
  const { route } = useApp();
  const path = route.split('?')[0];

  if (path === '/' || path === '') return <HomePage />;
  if (path === '/properties') return <SearchPage />;
  if (path.startsWith('/properties/')) {
    const id = path.replace('/properties/', '').split('/')[0];
    return <PropertyDetailPage propertyId={id} />;
  }
  if (path === '/about') return <AboutPage />;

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

  return <HomePage />;
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <RouterView />
        <ToastBanner />
      </AppProvider>
    </ErrorBoundary>
  );
}
