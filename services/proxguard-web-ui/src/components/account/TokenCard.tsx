import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../components/base/Card';
import { Button } from '../../components/base/Button';
import { Key, RefreshCw, LogOut } from 'lucide-react';

/**
 * T-435: Token Management Card
 * Shows masked token, replace and disconnect actions.
 */

interface TokenCardProps {
    maskedToken: string | null;
    onReplace: () => void;
    onDisconnect: () => void;
}

export const TokenCard: React.FC<TokenCardProps> = ({
    maskedToken,
    onReplace,
    onDisconnect,
}) => {
    const { t } = useTranslation();

    return (
        <Card className="p-6">
            <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2 mb-6">
                <Key className="w-5 h-5 text-slate-600" />
                {t('account.token.title')}
            </h2>

            <div className="space-y-4">
                {/* Masked Token Display */}
                <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                    <div className="text-xs text-slate-500 mb-1">{t('account.token.masked_label')}</div>
                    <div className="font-mono text-sm text-slate-800 tracking-wide">
                        {maskedToken || '••••••••'}
                    </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col sm:flex-row gap-3">
                    <Button variant="secondary" onClick={onReplace} className="flex-1">
                        <RefreshCw className="w-4 h-4 mr-2" />
                        {t('account.token.replace')}
                    </Button>
                    <Button variant="danger" onClick={onDisconnect} className="flex-1">
                        <LogOut className="w-4 h-4 mr-2" />
                        {t('account.token.disconnect')}
                    </Button>
                </div>

                {/* Warning Text */}
                <p className="text-xs text-slate-400">
                    {t('account.token.disconnect_warning')}
                </p>
            </div>
        </Card>
    );
};
