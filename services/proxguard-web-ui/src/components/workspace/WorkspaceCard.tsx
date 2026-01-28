import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../components/base/Card';
import { Badge } from '../../components/base/Badge';
import { detectEnvironment, getEnvironmentBadgeVariant, EnvironmentType } from '../../lib/env/heuristics';
import { Server, Wifi, WifiOff, Globe } from 'lucide-react';

/**
 * T-437: Workspace Card
 * Shows workspace connection status and environment.
 */

interface WorkspaceCardProps {
    workspaceName: string;
    endpoint: string;
    isConnected: boolean;
    backendVersion?: string | null;
}

const getEnvironmentBadgeKey = (env: EnvironmentType): string => {
    switch (env) {
        case 'local':
            return 'header_v2.workspace_badge_local';
        case 'staging':
            return 'header_v2.workspace_badge_staging';
        case 'production':
            return 'header_v2.workspace_badge_production';
    }
};

export const WorkspaceCard: React.FC<WorkspaceCardProps> = ({
    workspaceName,
    endpoint,
    isConnected,
    backendVersion,
}) => {
    const { t } = useTranslation();
    const environment = detectEnvironment(endpoint);
    const badgeVariant = getEnvironmentBadgeVariant(environment);

    return (
        <Card className="p-6">
            <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-primary/10 to-primary/5 rounded-xl flex items-center justify-center">
                        <Globe className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                        <h2 className="text-xl font-semibold text-slate-800">{workspaceName}</h2>
                        <div className="flex items-center gap-2 mt-1">
                            <Badge variant={badgeVariant}>
                                {t(getEnvironmentBadgeKey(environment))}
                            </Badge>
                            {isConnected ? (
                                <Badge variant="success">
                                    <Wifi className="w-3 h-3 mr-1" />
                                    {t('workspace.connection.status_ok')}
                                </Badge>
                            ) : (
                                <Badge variant="error">
                                    <WifiOff className="w-3 h-3 mr-1" />
                                    {t('workspace.connection.status_fail')}
                                </Badge>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-4 border-t border-slate-100">
                <div>
                    <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                        {t('workspace.endpoint')}
                    </label>
                    <div className="flex items-center gap-2 mt-1">
                        <Server className="w-4 h-4 text-slate-400" />
                        <span className="font-mono text-sm text-slate-700 truncate">{endpoint}</span>
                    </div>
                </div>

                <div>
                    <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                        {t('workspace.environment')}
                    </label>
                    <div className="mt-1 text-sm text-slate-700 capitalize">{environment}</div>
                </div>

                {backendVersion && (
                    <div>
                        <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                            {t('account.connection.backend_version')}
                        </label>
                        <div className="mt-1 font-mono text-sm text-slate-700">{backendVersion}</div>
                    </div>
                )}
            </div>
        </Card>
    );
};
