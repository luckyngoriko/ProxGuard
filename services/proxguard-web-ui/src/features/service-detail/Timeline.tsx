import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAudit } from '../../lib/api/hooks/useAudit';
import { CheckCircle, XCircle, Clock, User, RefreshCw } from 'lucide-react';
import { isInsufficientScopeError } from '../../lib/authz/useCapabilities';
import { PermissionEmptyState } from '../../components/authz/PermissionEmptyState';
import { useWhoami, getWhoamiData } from '../../lib/whoami/useWhoami';

/**
 * T-430: Activity Timeline (UI-API Mapping 2.2)
 * T-438/T-439: Permission-aware error handling with supportability
 * Translates raw audit events into human-readable timeline entries.
 */

// UI-API Mapping Table (Section 2.2)
const getHumanReadableText = (action: string, result: string, details: Record<string, unknown>): string => {
    const detail = details?.detail as string | undefined;

    if (action === 'apply' && result === 'ok') {
        if (detail === 'dns_changes_applied') return 'DNS configuration updated.';
        if (detail === 'new_container') return 'Service started successfully.';
        return 'Configuration applied successfully.';
    }
    if (action === 'apply' && result === 'failed') {
        if (detail === 'image_pull_error') return 'Could not download application image.';
        return 'Deployment failed.';
    }
    if (action === 'health_check' && result === 'failed') {
        if (detail === 'timeout') return 'Health check timed out. Retrying...';
        return 'Health check failed.';
    }
    if (action === 'health_check' && result === 'ok') {
        return 'Health check passed.';
    }
    if (action === 'user_action') {
        if (result === 'restart') return 'You requested a restart.';
        return `User action: ${result}`;
    }
    // Fallback for unknown action/result combinations
    return `${action}: ${result}`;
};

// Relative time formatting
const getRelativeTime = (ts: string): string => {
    const now = Date.now();
    const eventTime = new Date(ts).getTime();
    const diffMs = now - eventTime;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffSec < 10) return 'Just now';
    if (diffSec < 60) return `${diffSec}s ago`;
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHour < 24) return `${diffHour}h ago`;
    return `${diffDay}d ago`;
};

// Visual marker based on action/result (UI Mapping 2.2)
const getEventIcon = (action: string, result: string) => {
    if (action === 'apply' && result === 'ok') {
        return <CheckCircle className="w-4 h-4 text-green-500" />;
    }
    if (result === 'ok' || result === 'success' || result === 'passed') {
        return <CheckCircle className="w-4 h-4 text-green-500" />;
    }
    if (result === 'failed' || result === 'error' || result === 'rejected') {
        return <XCircle className="w-4 h-4 text-red-500" />;
    }
    if (action === 'user_action') {
        return <User className="w-4 h-4 text-blue-500" />;
    }
    if (action === 'health_check') {
        return <RefreshCw className="w-4 h-4 text-slate-400" />;
    }
    return <Clock className="w-4 h-4 text-slate-400" />;
};

// Dot color based on result (UI Mapping 2.2)
const getDotColor = (result: string): string => {
    if (result === 'ok' || result === 'success' || result === 'passed') return 'bg-green-500';
    if (result === 'failed' || result === 'error' || result === 'rejected') return 'bg-red-500';
    return 'bg-blue-500';
};

export const Timeline: React.FC<{ releaseId: string }> = ({ releaseId }) => {
    const { t } = useTranslation();
    const whoami = useWhoami();
    const whoamiData = getWhoamiData(whoami);
    const { data: events, isLoading, isError, error, refetch } = useAudit(releaseId);

    // T-438: Check for permission error
    const isPermissionError = isInsufficientScopeError(error);

    if (isLoading) {
        return (
            <div className="flex items-center gap-2 text-slate-400 text-sm p-4">
                <RefreshCw className="w-4 h-4 animate-spin" />
                {t('common.loading')}
            </div>
        );
    }

    // T-438/T-439: Permission state with request access CTA
    if (isPermissionError) {
        return (
            <PermissionEmptyState
                action="read_audit"
                missingScopes={['read:audit']}
                workspaceId={whoamiData?.workspace_id}
            />
        );
    }

    if (isError) {
        return (
            <div className="text-red-500 text-sm p-4">
                {t('common.error')} <button onClick={() => refetch()} className="underline">{t('common.retry')}</button>
            </div>
        );
    }

    // T-432: Calm empty state (not error styling)
    if (!events || events.length === 0) {
        return (
            <div className="text-center py-8 px-4">
                <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Clock className="w-6 h-6 text-slate-400" />
                </div>
                <h4 className="text-sm font-medium text-slate-600 mb-1">{t('empty.timeline.title')}</h4>
                <p className="text-xs text-slate-400">{t('empty.timeline.body')}</p>
            </div>
        );
    }

    // Sort by timestamp desc (newest first)
    const sortedEvents = [...events].sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime());

    return (
        <div className="border-l-2 border-slate-200 ml-3 space-y-4 py-2">
            {sortedEvents.map((evt) => (
                <div key={evt.id} className="relative pl-6">
                    {/* Dot indicator */}
                    <div className={`absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full border-2 border-white ${getDotColor(evt.result)}`} />

                    {/* Event content */}
                    <div className="flex items-start gap-2">
                        {getEventIcon(evt.action, evt.result)}
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-800">
                                {getHumanReadableText(evt.action, evt.result, evt.details)}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                                <span>{getRelativeTime(evt.ts)}</span>
                                <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                                <span>{evt.actor}</span>
                            </div>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

