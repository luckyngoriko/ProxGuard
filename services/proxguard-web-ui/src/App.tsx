import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import './index.css';
import './lib/i18n';

// Features
import { DashboardPage } from './features/dashboard/DashboardPage';
import { ServiceDetailPage } from './features/service-detail/ServiceDetailPage';
import { WizardModal } from './features/wizard/WizardModal';
import { OnboardingPage } from './features/onboarding/OnboardingPage';
import { AccountPage } from './features/account/AccountPage';
import { ProfileListPage } from './features/profiles/ProfileListPage';
import { WorkspacePage } from './features/workspace/WorkspacePage';

// Environment
import { detectEnvironment, getEnvironmentBadgeVariant, EnvironmentType } from './lib/env/heuristics';

// Components
import { ToastProvider, useToast } from './components/base/Toast';
import { Badge } from './components/base/Badge';

// Profiles
import { useProfileStore } from './lib/profiles/profileStore';

// Icons
import { Shield, User, Globe } from 'lucide-react';

// Setup Query Client
const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            refetchOnWindowFocus: false,
            retry: 1,
        },
    },
});

/**
 * Helper to get environment badge i18n key
 */
const getEnvBadgeKey = (env: EnvironmentType): string => {
    switch (env) {
        case 'local': return 'header_v2.workspace_badge_local';
        case 'staging': return 'header_v2.workspace_badge_staging';
        case 'production': return 'header_v2.workspace_badge_production';
    }
};

/**
 * T-437: Workspace-aware header with environment badge
 */
const AppHeader: React.FC = () => {
    const { t } = useTranslation();
    const location = useLocation();
    const activeProfile = useProfileStore((state) => state.getActiveProfile());

    const environment = activeProfile ? detectEnvironment(activeProfile.endpointBaseUrl) : null;
    const envBadgeVariant = environment ? getEnvironmentBadgeVariant(environment) : 'error';

    const isAccountPage = location.pathname === '/account';
    const isProfilesPage = location.pathname === '/profiles';
    const isWorkspacePage = location.pathname === '/workspace';

    return (
        <header className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-6">
            <Link to="/dashboard" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                <Shield className="w-6 h-6 text-primary" />
                <h1 className="text-xl font-bold text-slate-800">ProxGuard</h1>
            </Link>
            <div className="flex items-center gap-4">
                {/* Workspace Badge - links to workspace page */}
                <Link to="/workspace" className="hover:opacity-80 transition-opacity flex items-center gap-2">
                    <Badge variant={activeProfile ? 'success' : 'error'}>
                        <Globe className="w-3 h-3 mr-1" />
                        {activeProfile
                            ? t('header_v2.workspace_label', { name: activeProfile.name })
                            : t('header_v2.not_connected')
                        }
                    </Badge>
                    {environment && (
                        <Badge variant={envBadgeVariant}>
                            {t(getEnvBadgeKey(environment))}
                        </Badge>
                    )}
                </Link>

                {/* Account Link */}
                <Link
                    to="/account"
                    className={`text-sm flex items-center gap-1 transition-colors ${isAccountPage || isProfilesPage || isWorkspacePage
                            ? 'text-primary font-medium'
                            : 'text-slate-500 hover:text-slate-700'
                        }`}
                >
                    <User className="w-4 h-4" />
                    {t('header.account')}
                </Link>
            </div>
        </header>
    );
};

/**
 * T-436: Protected routes wrapper with profiles route
 */
const ProtectedRoutes: React.FC<{ onDisconnect: () => void }> = ({ onDisconnect }) => {
    return (
        <div className="min-h-screen bg-surface-secondary text-slate-900 font-sans">
            <AppHeader />
            <main className="max-w-7xl mx-auto py-8">
                <Routes>
                    <Route path="/" element={<Navigate to="/dashboard" replace />} />
                    <Route path="/dashboard" element={<DashboardPage />}>
                        <Route path="new" element={<WizardModal />} />
                    </Route>
                    <Route path="/services/:id" element={<ServiceDetailPage />} />
                    <Route path="/account" element={<AccountPage onDisconnect={onDisconnect} />} />
                    <Route path="/profiles" element={<ProfileListPage />} />
                    <Route path="/workspace" element={<WorkspacePage />} />
                    <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Routes>
            </main>
        </div>
    );
};

/**
 * T-436: Main App with profile-based auth routing
 */
const AppContent: React.FC = () => {
    const { showToast } = useToast();
    const { t } = useTranslation();

    // Initialize profile store (runs migration if needed)
    const { initialize, activeId, disconnect: disconnectProfile } = useProfileStore();

    // Initialize on mount
    useEffect(() => {
        initialize();
    }, [initialize]);

    // Subscribe to profile changes for reactivity
    const isAuthenticated = !!activeId;

    const handleDisconnect = () => {
        if (window.confirm(t('token.disconnect_confirm'))) {
            disconnectProfile();
            showToast(t('token.disconnect'), 'info');
        }
    };

    const handleConnect = () => {
        // Profile store already updated, just need to trigger re-render
        // The activeId change will handle this automatically
    };

    return (
        <BrowserRouter>
            {isAuthenticated ? (
                <ProtectedRoutes onDisconnect={handleDisconnect} />
            ) : (
                <Routes>
                    <Route path="*" element={<OnboardingPage onConnect={handleConnect} />} />
                </Routes>
            )}
        </BrowserRouter>
    );
};

const App: React.FC = () => {
    return (
        <QueryClientProvider client={queryClient}>
            <ToastProvider>
                <AppContent />
            </ToastProvider>
        </QueryClientProvider>
    );
};

export default App;
