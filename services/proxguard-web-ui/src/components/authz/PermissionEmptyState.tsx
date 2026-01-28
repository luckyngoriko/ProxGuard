/**
 * T-439/T-440: Permission Empty State Component
 * 
 * Unified component for displaying permission denials in a calm, human-friendly way.
 * Shows what's missing, explains why, and provides copy-for-support CTAs.
 */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Lock, Copy } from 'lucide-react';
import { Button } from '../base/Button';
import { useToast } from '../base/Toast';
import { useProfileStore } from '../../lib/profiles/profileStore';
import { PermissionAction, getPermissionMessage, formatMissingScopes } from '../../lib/authz/permissionCopy';
import { generateRequestAccessCopy } from '../../lib/authz/requestAccessCopy';
import { SupportCopyButton } from '../support/SupportCopyButton';
import { makeIssue, SUPPORT_CODES } from '../../lib/errors/taxonomy';

export interface PermissionEmptyStateProps {
    /** The action that was denied */
    action: PermissionAction;
    /** List of missing scope strings */
    missingScopes: string[];
    /** Optional workspace ID for context */
    workspaceId?: string | null;
    /** Optional release ID for context */
    releaseId?: string;
    /** Optional service ID for context */
    serviceId?: string;
}

export const PermissionEmptyState: React.FC<PermissionEmptyStateProps> = ({
    action,
    missingScopes,
    workspaceId,
    releaseId,
    serviceId,
}) => {
    const { t } = useTranslation();
    const { showToast } = useToast();
    const activeProfile = useProfileStore((state) => state.getActiveProfile());

    const { titleKey, bodyKey } = getPermissionMessage(action);
    const scopesLabel = formatMissingScopes(missingScopes);

    // T-440: Create UxIssue for support request
    const issue = makeIssue(
        'insufficient_scope',
        'warning',
        'auth.insufficient_scope.title',
        'auth.insufficient_scope.body',
        'request_access',
        SUPPORT_CODES.INSUFFICIENT_SCOPE,
        { missing: missingScopes }
    );

    const handleCopyRequest = async () => {
        const text = generateRequestAccessCopy({
            action,
            missingScopes,
            workspaceId,
            endpoint: activeProfile?.endpointBaseUrl,
        });

        try {
            await navigator.clipboard.writeText(text);
            showToast(t('support.copy_success'), 'success');
        } catch {
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = text;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            showToast(t('support.copy_success'), 'success');
        }
    };

    return (
        <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
            {/* Icon */}
            <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center mb-4">
                <Lock className="w-8 h-8 text-amber-500" />
            </div>

            {/* Title */}
            <h3 className="text-lg font-semibold text-slate-800 mb-2">
                {t(titleKey)}
            </h3>

            {/* Body */}
            <p className="text-sm text-slate-500 mb-4 max-w-md">
                {t(bodyKey)}
            </p>

            {/* Missing Scopes */}
            <div className="mb-6">
                <span className="text-xs text-slate-400">{t('permissions.missing.scopes_label')}</span>
                <div className="mt-1 flex flex-wrap gap-2 justify-center">
                    {missingScopes.map((scope) => (
                        <span
                            key={scope}
                            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600"
                        >
                            {scope}
                        </span>
                    ))}
                </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3">
                <Button variant="outline" onClick={handleCopyRequest}>
                    <Copy className="w-4 h-4 mr-2" />
                    {t('support.request_access')}
                </Button>
                <SupportCopyButton
                    issue={issue}
                    releaseId={releaseId}
                    serviceId={serviceId}
                    variant="ghost"
                    size="sm"
                />
            </div>

            {/* Human-readable scope explanation */}
            <p className="mt-4 text-xs text-slate-400">
                {t('permissions.missing.needs')}: {scopesLabel}
            </p>
        </div>
    );
};
