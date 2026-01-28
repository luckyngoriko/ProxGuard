import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { WorkspaceCard } from '../../components/workspace/WorkspaceCard';
import { ManagedStatusCard } from '../../components/managed/ManagedStatusCard';
import { Card } from '../../components/base/Card';
import { Badge } from '../../components/base/Badge';
import { Button } from '../../components/base/Button';
import { useProfileStore } from '../../lib/profiles/profileStore';
import { isProduction } from '../../lib/env/heuristics';
import { Settings, FileText, Shield, AlertTriangle, Key, Lock, User } from 'lucide-react';

/**
 * T-437: Workspace Page
 * Overview of current workspace connection.
 */

interface HealthResponse {
    status: string;
    version?: string;
}

interface WhoamiResponse {
    workspace_id: string;
    workspace_name: string;
    actor_id: string;
    actor_type: string;
    scopes: string[];
    issued_at: string;
    token_fingerprint: string;
}

const WHOAMI_ENABLED = import.meta.env.VITE_WHOAMI_ENABLED === 'true';

export const WorkspacePage: React.FC = () => {
    const { t } = useTranslation();
    const activeProfile = useProfileStore((state) => state.getActiveProfile());

    const [isConnected, setIsConnected] = useState(false);
    const [backendVersion, setBackendVersion] = useState<string | null>(null);
    const [whoamiData, setWhoamiData] = useState<WhoamiResponse | null>(null);
    const [whoamiError, setWhoamiError] = useState<string | null>(null);
    const [isLoadingWhoami, setIsLoadingWhoami] = useState(false);

    const endpoint = activeProfile?.endpointBaseUrl || window.location.origin;
    const showProductionBanner = activeProfile && isProduction(activeProfile.endpointBaseUrl);

    // Check connection + optionally call whoami
    useEffect(() => {
        const checkConnection = async () => {
            if (!activeProfile) {
                setIsConnected(false);
                return;
            }

            try {
                const healthUrl = `${endpoint.replace(/\/$/, '')}/api/v1/health`;
                const response = await fetch(healthUrl, {
                    headers: {
                        'Authorization': `Bearer ${activeProfile.token}`,
                        'Content-Type': 'application/json',
                    },
                });

                if (response.ok) {
                    const data: HealthResponse = await response.json();
                    setIsConnected(true);
                    setBackendVersion(data.version || null);

                    // Optionally call whoami if flag enabled
                    if (WHOAMI_ENABLED) {
                        fetchWhoami();
                    }
                } else {
                    setIsConnected(false);
                }
            } catch {
                setIsConnected(false);
            }
        };

        const fetchWhoami = async () => {
            if (!activeProfile) return;

            setIsLoadingWhoami(true);
            setWhoamiError(null);

            try {
                const whoamiUrl = `${endpoint.replace(/\/$/, '')}/api/v1/whoami`;
                const response = await fetch(whoamiUrl, {
                    headers: {
                        'Authorization': `Bearer ${activeProfile.token}`,
                        'Content-Type': 'application/json',
                    },
                });

                if (response.ok) {
                    const data: WhoamiResponse = await response.json();
                    setWhoamiData(data);
                } else if (response.status === 401 || response.status === 403) {
                    setWhoamiError(t('errors.whoami_access_denied'));
                } else {
                    setWhoamiError(t('errors.whoami_unavailable'));
                }
            } catch {
                setWhoamiError(t('errors.whoami_unavailable'));
            } finally {
                setIsLoadingWhoami(false);
            }
        };

        checkConnection();
    }, [activeProfile, endpoint, t]);

    if (!activeProfile) {
        return (
            <div className="max-w-2xl mx-auto px-6 py-8">
                <p className="text-slate-500">{t('header_v2.not_connected')}</p>
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto px-6 py-8">
            {/* Production Banner */}
            {showProductionBanner && (
                <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
                    <p className="text-sm text-amber-800">
                        {t('workspace.production_banner')}
                    </p>
                </div>
            )}

            {/* Header */}
            <div className="flex items-center gap-3 mb-8">
                <div className="w-12 h-12 bg-gradient-to-br from-slate-100 to-slate-50 rounded-xl flex items-center justify-center">
                    <Shield className="w-6 h-6 text-slate-600" />
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">
                        {t('workspace.title')}
                    </h1>
                    <p className="text-sm text-slate-500">
                        {t('workspace.subtitle')}
                    </p>
                </div>
            </div>

            {/* Cards */}
            <div className="space-y-6">
                {/* Workspace Card */}
                <WorkspaceCard
                    workspaceName={activeProfile.name}
                    endpoint={activeProfile.endpointBaseUrl}
                    isConnected={isConnected}
                    backendVersion={backendVersion}
                />

                {/* T-441: Managed Agent Status */}
                <ManagedStatusCard />

                {/* Permissions Card (when whoami enabled) */}
                {WHOAMI_ENABLED && (
                    <Card className="p-6">
                        <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2 mb-4">
                            <Key className="w-5 h-5 text-slate-600" />
                            {t('workspace.permissions.title')}
                        </h2>

                        {isLoadingWhoami && (
                            <p className="text-sm text-slate-500">{t('workspace.permissions.loading')}</p>
                        )}

                        {whoamiError && (
                            <div className="flex items-center gap-2 text-amber-600 text-sm bg-amber-50 p-3 rounded-lg">
                                <Lock className="w-4 h-4" />
                                <span>{whoamiError}</span>
                            </div>
                        )}

                        {whoamiData && (
                            <div className="space-y-4">
                                <div>
                                    <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                                        {t('workspace.permissions.actor_label')}
                                    </label>
                                    <div className="flex items-center gap-2 mt-1">
                                        <User className="w-4 h-4 text-slate-400" />
                                        <span className="text-sm text-slate-700 capitalize">{whoamiData.actor_type}</span>
                                        <span className="text-xs text-slate-400 font-mono">({whoamiData.actor_id})</span>
                                    </div>
                                </div>

                                <div>
                                    <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                                        {t('workspace.permissions.scopes_label')}
                                    </label>
                                    <div className="flex flex-wrap gap-2 mt-2">
                                        {whoamiData.scopes.map((scope) => (
                                            <Badge key={scope} variant="info">
                                                {scope}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {!isLoadingWhoami && !whoamiError && !whoamiData && (
                            <p className="text-sm text-slate-500">{t('workspace.permissions.unavailable')}</p>
                        )}
                    </Card>
                )}

                {/* Actions */}
                <Card className="p-6">
                    <h2 className="text-lg font-semibold text-slate-800 mb-4">
                        {t('common.manage')}
                    </h2>
                    <div className="flex flex-col sm:flex-row gap-3">
                        <Link to="/profiles" className="flex-1">
                            <Button variant="secondary" className="w-full">
                                <Settings className="w-4 h-4 mr-2" />
                                {t('workspace.actions.manage_connections')}
                            </Button>
                        </Link>
                        <Link to="/account" className="flex-1">
                            <Button variant="secondary" className="w-full">
                                <FileText className="w-4 h-4 mr-2" />
                                {t('workspace.actions.view_diagnostics')}
                            </Button>
                        </Link>
                    </div>
                </Card>
            </div>
        </div>
    );
};
