import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/base/Button';
import { Card } from '../../components/base/Card';
import { useToast } from '../../components/base/Toast';
import { setToken } from '../../lib/auth/storage';
import { Shield, Eye, EyeOff, CheckCircle, AlertCircle, Lock } from 'lucide-react';

/**
 * T-434: Token Entry Card
 * Secure token input with test connection flow.
 * Human-readable error messages, no raw stack traces.
 */

interface TokenEntryCardProps {
    onSuccess: () => void;
}

/**
 * Map API errors to human-readable i18n keys
 */
const mapErrorToKey = (error: unknown): string => {
    if (error instanceof Error) {
        // Network errors
        if (error.message.includes('Network') || error.message.includes('fetch')) {
            return 'errors.network';
        }
    }

    // Axios-style error with response
    const axiosError = error as { response?: { status?: number } };
    if (axiosError?.response?.status) {
        const status = axiosError.response.status;
        if (status === 401 || status === 403) {
            return 'errors.access_denied';
        }
        if (status >= 500) {
            return 'errors.server';
        }
    }

    return 'errors.unknown';
};

export const TokenEntryCard: React.FC<TokenEntryCardProps> = ({ onSuccess }) => {
    const { t } = useTranslation();
    const { showToast } = useToast();
    const navigate = useNavigate();

    const [token, setTokenValue] = useState('');
    const [showToken, setShowToken] = useState(false);
    const [isTesting, setIsTesting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isConnected, setIsConnected] = useState(false);

    // Basic local validation
    const isValidFormat = token.length >= 8;

    const handleTestConnection = async () => {
        if (!isValidFormat) return;

        setIsTesting(true);
        setError(null);

        try {
            // Test connection to health endpoint with token
            const response = await fetch('/api/v1/health', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                throw { response: { status: response.status } };
            }

            // Success - save token and navigate
            setToken(token);
            setIsConnected(true);
            showToast(t('token.connected'), 'success');

            // Short delay to show success state
            setTimeout(() => {
                onSuccess();
                navigate('/dashboard');
            }, 500);

        } catch (err) {
            const errorKey = mapErrorToKey(err);
            setError(t(errorKey));
        } finally {
            setIsTesting(false);
        }
    };

    return (
        <Card className="w-full max-w-md mx-auto">
            <div className="p-6">
                {/* Header */}
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                        <Lock className="w-5 h-5 text-primary" />
                    </div>
                    <h2 className="text-lg font-semibold text-slate-800">
                        {t('token.title')}
                    </h2>
                </div>

                {/* Token Input */}
                <div className="space-y-4">
                    <div className="relative">
                        <input
                            type={showToken ? 'text' : 'password'}
                            value={token}
                            onChange={(e) => setTokenValue(e.target.value)}
                            placeholder={t('token.placeholder')}
                            className="w-full px-4 py-3 pr-20 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors font-mono text-sm"
                            disabled={isConnected}
                        />
                        <button
                            type="button"
                            onClick={() => setShowToken(!showToken)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs flex items-center gap-1"
                        >
                            {showToken ? (
                                <>
                                    <EyeOff className="w-4 h-4" />
                                    {t('token.hide')}
                                </>
                            ) : (
                                <>
                                    <Eye className="w-4 h-4" />
                                    {t('token.show')}
                                </>
                            )}
                        </button>
                    </div>

                    {/* Error Display */}
                    {error && (
                        <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 p-3 rounded-lg">
                            <AlertCircle className="w-4 h-4 flex-shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* Success Display */}
                    {isConnected && (
                        <div className="flex items-center gap-2 text-green-600 text-sm bg-green-50 p-3 rounded-lg">
                            <CheckCircle className="w-4 h-4 flex-shrink-0" />
                            <span>{t('token.connected')}</span>
                        </div>
                    )}

                    {/* Test Connection Button */}
                    <Button
                        onClick={handleTestConnection}
                        disabled={!isValidFormat || isTesting || isConnected}
                        className="w-full"
                    >
                        {isTesting ? (
                            <>
                                <Shield className="w-4 h-4 mr-2 animate-pulse" />
                                {t('token.testing')}
                            </>
                        ) : isConnected ? (
                            <>
                                <CheckCircle className="w-4 h-4 mr-2" />
                                {t('token.connected')}
                            </>
                        ) : (
                            <>
                                <Shield className="w-4 h-4 mr-2" />
                                {t('token.test_connection')}
                            </>
                        )}
                    </Button>
                </div>
            </div>
        </Card>
    );
};
