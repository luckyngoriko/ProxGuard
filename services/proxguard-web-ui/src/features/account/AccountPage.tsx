import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ConnectionCard } from '../../components/account/ConnectionCard';
import { DiagnosticsCard } from '../../components/account/DiagnosticsCard';
import { ConfirmModal } from '../../components/base/ConfirmModal';
import { Button } from '../../components/base/Button';
import { Card } from '../../components/base/Card';
import { useToast } from '../../components/base/Toast';
import { useProfileStore } from '../../lib/profiles/profileStore';
import { getMaskedToken } from '../../lib/profiles/types';
import { User, Link2, Settings } from 'lucide-react';

/**
 * T-436: Account Page
 * Shows active profile connection info and diagnostics.
 */

interface HealthResponse {
    status: string;
    version?: string;
}

interface AccountPageProps {
    onDisconnect: () => void;
}

export const AccountPage: React.FC<AccountPageProps> = ({ onDisconnect }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { showToast } = useToast();

    const activeProfile = useProfileStore((state) => state.getActiveProfile());
    const disconnectProfile = useProfileStore((state) => state.disconnect);

    const [isConnected, setIsConnected] = useState(false);
    const [backendVersion, setBackendVersion] = useState<string | null>(null);
    const [lastCheck, setLastCheck] = useState<Date | null>(null);
    const [showDisconnectModal, setShowDisconnectModal] = useState(false);

    const endpoint = activeProfile?.endpointBaseUrl || window.location.origin;
    const apiUrl = `${endpoint}/api/v1`;

    // Check connection status on mount and when profile changes
    useEffect(() => {
        const checkConnection = async () => {
            if (!activeProfile) {
                setIsConnected(false);
                return;
            }

            try {
                const testUrl = `${endpoint.replace(/\/$/, '')}/api/v1/health`;
                const response = await fetch(testUrl, {
                    headers: {
                        'Authorization': `Bearer ${activeProfile.token}`,
                        'Content-Type': 'application/json',
                    },
                });

                if (response.ok) {
                    const data: HealthResponse = await response.json();
                    setIsConnected(true);
                    setBackendVersion(data.version || null);
                    setLastCheck(new Date());
                } else {
                    setIsConnected(false);
                }
            } catch {
                setIsConnected(false);
            }
        };

        checkConnection();
    }, [activeProfile, endpoint]);

    const handleDisconnect = () => {
        disconnectProfile();
        showToast(t('token.disconnect'), 'info');
        onDisconnect();
        navigate('/');
    };

    return (
        <div className="max-w-2xl mx-auto px-6 py-8">
            {/* Header */}
            <div className="flex items-center gap-3 mb-8">
                <div className="w-12 h-12 bg-gradient-to-br from-slate-100 to-slate-50 rounded-xl flex items-center justify-center">
                    <User className="w-6 h-6 text-slate-600" />
                </div>
                <h1 className="text-2xl font-bold text-slate-800">
                    {t('account.title')}
                </h1>
            </div>

            {/* Cards */}
            <div className="space-y-6">
                {/* Active Profile Info */}
                {activeProfile && (
                    <Card className="p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                                <Link2 className="w-5 h-5 text-slate-600" />
                                {t('profiles.title')}
                            </h2>
                            <Link
                                to="/profiles"
                                className="text-sm text-primary hover:text-primary/80 flex items-center gap-1"
                            >
                                <Settings className="w-4 h-4" />
                                {t('header_v2.manage_connections')}
                            </Link>
                        </div>
                        <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                            <div className="font-semibold text-slate-800">{activeProfile.name}</div>
                            <div className="text-xs text-slate-500 font-mono mt-1">{activeProfile.endpointBaseUrl}</div>
                            <div className="text-xs text-slate-400 font-mono mt-1">
                                {getMaskedToken(activeProfile.token)}
                            </div>
                        </div>
                    </Card>
                )}

                <ConnectionCard
                    isConnected={isConnected}
                    endpoint={apiUrl}
                    backendVersion={backendVersion}
                    lastCheck={lastCheck}
                />

                <DiagnosticsCard
                    backendVersion={backendVersion}
                    lastCheck={lastCheck}
                    apiUrl={apiUrl}
                    activeProfileName={activeProfile?.name}
                />

                {/* Disconnect Section */}
                <Card className="p-6">
                    <h2 className="text-lg font-semibold text-slate-800 mb-4">
                        {t('danger.title')}
                    </h2>
                    <p className="text-sm text-slate-500 mb-4">
                        {t('account.token.disconnect_warning')}
                    </p>
                    <Button variant="danger" onClick={() => setShowDisconnectModal(true)}>
                        {t('account.token.disconnect')}
                    </Button>
                </Card>
            </div>

            {/* Disconnect Confirm Modal */}
            <ConfirmModal
                isOpen={showDisconnectModal}
                title={t('token.disconnect_confirm')}
                body={t('account.token.disconnect_warning')}
                confirmLabel={t('account.token.disconnect')}
                cancelLabel={t('danger.modal.cancel')}
                danger={true}
                onConfirm={handleDisconnect}
                onCancel={() => setShowDisconnectModal(false)}
            />
        </div>
    );
};
