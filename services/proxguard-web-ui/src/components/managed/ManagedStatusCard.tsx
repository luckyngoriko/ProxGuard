/**
 * T-441: Managed Status Card
 * 
 * Shows agent reachability, runtime status, and last restart time.
 */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Card } from '../base/Card';
import { Badge } from '../base/Badge';
import { Button } from '../base/Button';
import { SupportCopyButton } from '../support/SupportCopyButton';
import { useProfileStore } from '../../lib/profiles/profileStore';
import { mapApiErrorToUx } from '../../lib/errors/mapApiErrorToUx';
import { Server, Activity, RefreshCw, Clock, AlertCircle } from 'lucide-react';

interface AgentStatus {
    version: string;
    runtime_name: string;
    runtime_up: boolean;
    runtime_image: string;
    container_status: string;
    uptime_seconds: number | null;
    agent_uptime_seconds: number;
    last_restart_ts: string | null;
}

export const ManagedStatusCard: React.FC = () => {
    const { t } = useTranslation();
    const activeProfile = useProfileStore((state) => state.getActiveProfile());

    const { data, isLoading, isError, error, refetch } = useQuery<AgentStatus>({
        queryKey: ['agent-status', activeProfile?.id],
        queryFn: async () => {
            if (!activeProfile) {
                throw new Error('No active profile');
            }

            const endpoint = activeProfile.endpointBaseUrl.replace(/\/$/, '');
            // Agent runs on a different port or path - assuming proxied through orchestrator
            const response = await fetch(`${endpoint}/api/v1/agent/status`, {
                headers: {
                    'Authorization': `Bearer ${activeProfile.token}`,
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                const err = new Error('Agent status failed') as Error & { status: number };
                err.status = response.status;
                throw err;
            }

            return response.json();
        },
        enabled: !!activeProfile,
        refetchInterval: 30000, // Poll every 30s
        retry: 1,
    });

    const formatUptime = (seconds: number | null): string => {
        if (!seconds) return t('managed.status.unknown');
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        if (hours > 0) {
            return t('managed.status.uptime_hours', { hours, minutes });
        }
        return t('managed.status.uptime_minutes', { minutes });
    };

    // If no active profile, don't show
    if (!activeProfile) {
        return null;
    }

    // Loading state
    if (isLoading) {
        return (
            <Card className="p-6">
                <div className="flex items-center gap-3 animate-pulse">
                    <div className="w-10 h-10 bg-slate-200 rounded-lg" />
                    <div className="flex-1">
                        <div className="h-4 bg-slate-200 rounded w-1/3 mb-2" />
                        <div className="h-3 bg-slate-100 rounded w-1/2" />
                    </div>
                </div>
            </Card>
        );
    }

    // Error state - calm, supportable
    if (isError) {
        const issue = mapApiErrorToUx(error);
        return (
            <Card className="p-6">
                <div className="flex items-start gap-4">
                    <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <AlertCircle className="w-5 h-5 text-amber-600" />
                    </div>
                    <div className="flex-1">
                        <h3 className="font-semibold text-slate-800 mb-1">
                            {t('managed.status.unreachable_title')}
                        </h3>
                        <p className="text-sm text-slate-500 mb-3">
                            {t('managed.status.unreachable_body')}
                        </p>
                        <div className="flex gap-2">
                            <Button variant="outline" size="sm" onClick={() => refetch()}>
                                <RefreshCw className="w-4 h-4 mr-2" />
                                {t('actions.retry')}
                            </Button>
                            <SupportCopyButton issue={issue} variant="ghost" size="sm" />
                        </div>
                    </div>
                </div>
            </Card>
        );
    }

    // Success - show status
    return (
        <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                    <Server className="w-5 h-5 text-slate-600" />
                    {t('managed.status.title')}
                </h2>
                <Button variant="ghost" size="sm" onClick={() => refetch()}>
                    <RefreshCw className="w-4 h-4" />
                </Button>
            </div>

            <div className="grid grid-cols-2 gap-4">
                {/* Agent Status */}
                <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                        {t('managed.status.agent_label')}
                    </label>
                    <div className="flex items-center gap-2">
                        <Badge variant="success">{t('managed.status.connected')}</Badge>
                        <span className="text-xs text-slate-400">v{data?.version}</span>
                    </div>
                </div>

                {/* Runtime Status */}
                <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                        {t('managed.status.runtime_label')}
                    </label>
                    <div className="flex items-center gap-2">
                        {data?.runtime_up ? (
                            <>
                                <Activity className="w-4 h-4 text-green-500" />
                                <Badge variant="success">{t('managed.status.running')}</Badge>
                            </>
                        ) : (
                            <>
                                <Activity className="w-4 h-4 text-red-500" />
                                <Badge variant="error">{t('managed.status.stopped')}</Badge>
                            </>
                        )}
                    </div>
                </div>

                {/* Uptime */}
                <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                        {t('managed.status.uptime_label')}
                    </label>
                    <div className="flex items-center gap-2 text-sm text-slate-700">
                        <Clock className="w-4 h-4 text-slate-400" />
                        {formatUptime(data?.uptime_seconds ?? null)}
                    </div>
                </div>

                {/* Runtime Name */}
                <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                        {t('managed.status.container_label')}
                    </label>
                    <p className="text-sm text-slate-700 font-mono truncate">
                        {data?.runtime_name || '-'}
                    </p>
                </div>
            </div>
        </Card>
    );
};
