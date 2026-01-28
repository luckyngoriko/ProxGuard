import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../components/base/Card';
import { Button } from '../../components/base/Button';
import { useToast } from '../../components/base/Toast';
import { FileText, Copy, Download } from 'lucide-react';

/**
 * T-435/T-438/T-439: Diagnostics Card
 * Support-grade diagnostics export (no secrets).
 */

interface DiagnosticsData {
    frontend_version: string;
    backend_version: string | null;
    environment: string;
    active_profile: string | null;
    api_url: string;
    last_health_check: string | null;
    browser: string;
    platform: string;
    timestamp: string;
    // T-438: Whoami info (if enabled)
    workspace_id?: string | null;
    scopes?: string[] | null;
}

interface DiagnosticsCardProps {
    backendVersion: string | null;
    lastCheck: Date | null;
    apiUrl: string;
    activeProfileName?: string | null;
    // T-438: Optional whoami data
    workspaceId?: string | null;
    scopes?: string[] | null;
}

/**
 * T-439: Detect environment from endpoint URL
 */
function detectEnvironment(endpoint: string): string {
    const lower = endpoint.toLowerCase();
    if (lower.includes('localhost') || lower.includes('127.0.0.1') || lower.includes(':8')) {
        return 'local';
    }
    if (lower.includes('staging') || lower.includes('stage') || lower.includes('dev')) {
        return 'staging';
    }
    return 'production';
}

export const DiagnosticsCard: React.FC<DiagnosticsCardProps> = ({
    backendVersion,
    lastCheck,
    apiUrl,
    activeProfileName,
    workspaceId,
    scopes,
}) => {
    const { t } = useTranslation();
    const { showToast } = useToast();

    const getDiagnosticsData = (): DiagnosticsData => {
        const data: DiagnosticsData = {
            frontend_version: import.meta.env.VITE_APP_VERSION || '1.0.0',
            backend_version: backendVersion,
            environment: detectEnvironment(apiUrl),
            active_profile: activeProfileName || null,
            api_url: apiUrl,
            last_health_check: lastCheck?.toISOString() || null,
            browser: navigator.userAgent,
            platform: navigator.platform,
            timestamp: new Date().toISOString(),
        };

        // T-438: Include whoami info if available (never include token or full fingerprint)
        if (workspaceId) {
            data.workspace_id = workspaceId;
        }
        if (scopes) {
            data.scopes = scopes;
        }

        return data;
    };

    const handleCopy = async () => {
        const data = getDiagnosticsData();
        const text = JSON.stringify(data, null, 2);

        try {
            await navigator.clipboard.writeText(text);
            showToast(t('account.diagnostics.copied'), 'success');
        } catch {
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = text;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            showToast(t('account.diagnostics.copied'), 'success');
        }
    };

    const handleDownload = () => {
        const data = getDiagnosticsData();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = 'proxguard-diagnostics.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    return (
        <Card className="p-6">
            <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2 mb-2">
                <FileText className="w-5 h-5 text-slate-600" />
                {t('account.diagnostics.title')}
            </h2>
            <p className="text-sm text-slate-500 mb-6">
                {t('account.diagnostics.description')}
            </p>

            <div className="flex flex-col sm:flex-row gap-3">
                <Button variant="secondary" onClick={handleCopy} className="flex-1">
                    <Copy className="w-4 h-4 mr-2" />
                    {t('account.diagnostics.copy')}
                </Button>
                <Button variant="secondary" onClick={handleDownload} className="flex-1">
                    <Download className="w-4 h-4 mr-2" />
                    {t('account.diagnostics.download')}
                </Button>
            </div>
        </Card>
    );
};
