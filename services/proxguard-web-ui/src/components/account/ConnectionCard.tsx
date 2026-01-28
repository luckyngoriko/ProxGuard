import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../components/base/Card';
import { Badge } from '../../components/base/Badge';
import { Wifi, WifiOff, Server, Clock, Globe } from 'lucide-react';

/**
 * T-435: Connection Status Card
 * Shows connection state, endpoint, backend version, last check.
 */

interface ConnectionCardProps {
    isConnected: boolean;
    endpoint: string;
    backendVersion: string | null;
    lastCheck: Date | null;
}

const formatRelativeTime = (date: Date): string => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;

    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
};

export const ConnectionCard: React.FC<ConnectionCardProps> = ({
    isConnected,
    endpoint,
    backendVersion,
    lastCheck,
}) => {
    const { t } = useTranslation();

    return (
        <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                    <Wifi className="w-5 h-5 text-slate-600" />
                    {t('account.connection.title')}
                </h2>
                <Badge variant={isConnected ? 'success' : 'error'}>
                    {isConnected ? (
                        <><Wifi className="w-3 h-3 mr-1" /> {t('account.connection.connected')}</>
                    ) : (
                        <><WifiOff className="w-3 h-3 mr-1" /> {t('account.connection.not_connected')}</>
                    )}
                </Badge>
            </div>

            <div className="space-y-4">
                {/* Endpoint */}
                <div className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Globe className="w-4 h-4 text-slate-500" />
                    </div>
                    <div>
                        <div className="text-xs text-slate-500 mb-0.5">{t('account.connection.endpoint')}</div>
                        <div className="text-sm font-mono text-slate-800">{endpoint}</div>
                    </div>
                </div>

                {/* Backend Version */}
                <div className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Server className="w-4 h-4 text-slate-500" />
                    </div>
                    <div>
                        <div className="text-xs text-slate-500 mb-0.5">{t('account.connection.backend_version')}</div>
                        <div className="text-sm font-mono text-slate-800">
                            {backendVersion || t('account.connection.unknown')}
                        </div>
                    </div>
                </div>

                {/* Last Check */}
                <div className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Clock className="w-4 h-4 text-slate-500" />
                    </div>
                    <div>
                        <div className="text-xs text-slate-500 mb-0.5">{t('account.connection.last_check')}</div>
                        <div className="text-sm text-slate-800">
                            {lastCheck ? formatRelativeTime(lastCheck) : t('account.connection.unknown')}
                        </div>
                    </div>
                </div>
            </div>
        </Card>
    );
};
