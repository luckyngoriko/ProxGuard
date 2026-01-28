/**
 * T-440: Support Copy Button Component
 * 
 * Copies support request to clipboard with toast feedback.
 */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Copy } from 'lucide-react';
import { Button } from '../base/Button';
import { useToast } from '../base/Toast';
import { useProfileStore } from '../../lib/profiles/profileStore';
import { useWhoami, getWhoamiData } from '../../lib/whoami/useWhoami';
import { buildHumanSupportRequest, SupportRequestContext } from '../../lib/support/supportRequest';
import { UxIssue } from '../../lib/errors/taxonomy';

export interface SupportCopyButtonProps {
    /** The issue context for the support request */
    issue?: UxIssue;
    /** Optional release ID */
    releaseId?: string;
    /** Optional service ID */
    serviceId?: string;
    /** Button variant */
    variant?: 'primary' | 'secondary' | 'ghost' | 'outline';
    /** Button size */
    size?: 'sm' | 'md' | 'lg';
    /** Custom class name */
    className?: string;
}

export const SupportCopyButton: React.FC<SupportCopyButtonProps> = ({
    issue,
    releaseId,
    serviceId,
    variant = 'outline',
    size = 'sm',
    className,
}) => {
    const { t } = useTranslation();
    const { showToast } = useToast();
    const activeProfile = useProfileStore((state) => state.getActiveProfile());
    const whoami = useWhoami();
    const whoamiData = getWhoamiData(whoami);

    const handleCopy = async () => {
        const context: SupportRequestContext = {
            issue,
            endpoint: activeProfile?.endpointBaseUrl,
            workspaceId: whoamiData?.workspace_id,
            scopes: whoamiData?.scopes,
            releaseId,
            serviceId,
            currentPage: window.location.pathname,
        };

        const text = buildHumanSupportRequest(context);

        try {
            await navigator.clipboard.writeText(text);
            showToast(t('support.copied'), 'success');
        } catch {
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = text;
            document.body.appendChild(textArea);
            textArea.select();
            try {
                document.execCommand('copy');
                showToast(t('support.copied'), 'success');
            } catch {
                showToast(t('support.copy_failed'), 'error');
            }
            document.body.removeChild(textArea);
        }
    };

    return (
        <Button
            variant={variant}
            size={size}
            onClick={handleCopy}
            className={className}
        >
            <Copy className="w-4 h-4 mr-2" />
            {t('support.copy_request')}
        </Button>
    );
};
