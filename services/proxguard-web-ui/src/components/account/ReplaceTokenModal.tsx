import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/base/Button';
import { useToast } from '../../components/base/Toast';
import { replaceToken } from '../../lib/auth/storage';
import { Shield, Eye, EyeOff, CheckCircle, AlertCircle, X } from 'lucide-react';

/**
 * T-435: Replace Token Modal
 * Test and replace token without reload.
 */

interface ReplaceTokenModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

/**
 * Map API errors to human-readable i18n keys
 */
const mapErrorToKey = (error: unknown): string => {
    if (error instanceof Error) {
        if (error.message.includes('Network') || error.message.includes('fetch')) {
            return 'errors.network';
        }
    }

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

export const ReplaceTokenModal: React.FC<ReplaceTokenModalProps> = ({
    isOpen,
    onClose,
    onSuccess,
}) => {
    const { t } = useTranslation();
    const { showToast } = useToast();

    const [token, setToken] = useState('');
    const [showToken, setShowToken] = useState(false);
    const [isTesting, setIsTesting] = useState(false);
    const [isValid, setIsValid] = useState<boolean | null>(null);
    const [error, setError] = useState<string | null>(null);

    const isValidFormat = token.length >= 8;

    const handleTest = async () => {
        if (!isValidFormat) return;

        setIsTesting(true);
        setError(null);
        setIsValid(null);

        try {
            const response = await fetch('/api/v1/health', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                throw { response: { status: response.status } };
            }

            setIsValid(true);
        } catch (err) {
            const errorKey = mapErrorToKey(err);
            setError(t(errorKey));
            setIsValid(false);
        } finally {
            setIsTesting(false);
        }
    };

    const handleSave = () => {
        if (!isValid) return;

        replaceToken(token);
        showToast(t('token_replace.success'), 'success');
        onSuccess();
        handleClose();
    };

    const handleClose = () => {
        setToken('');
        setShowToken(false);
        setIsValid(null);
        setError(null);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/50"
                onClick={handleClose}
            />

            {/* Modal */}
            <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md mx-4 p-6">
                {/* Close Button */}
                <button
                    onClick={handleClose}
                    className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
                >
                    <X className="w-5 h-5" />
                </button>

                {/* Header */}
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                        <Shield className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                        <h2 className="text-lg font-semibold text-slate-800">
                            {t('token_replace.title')}
                        </h2>
                        <p className="text-sm text-slate-500">
                            {t('token_replace.body')}
                        </p>
                    </div>
                </div>

                {/* Token Input */}
                <div className="space-y-4">
                    <div className="relative">
                        <input
                            type={showToken ? 'text' : 'password'}
                            value={token}
                            onChange={(e) => {
                                setToken(e.target.value);
                                setIsValid(null);
                                setError(null);
                            }}
                            placeholder={t('token.placeholder')}
                            className="w-full px-4 py-3 pr-20 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors font-mono text-sm"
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
                    {isValid && (
                        <div className="flex items-center gap-2 text-green-600 text-sm bg-green-50 p-3 rounded-lg">
                            <CheckCircle className="w-4 h-4 flex-shrink-0" />
                            <span>{t('token.connected')}</span>
                        </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-3 pt-2">
                        <Button
                            variant="secondary"
                            onClick={handleClose}
                            className="flex-1"
                        >
                            {t('token_replace.cancel')}
                        </Button>
                        {!isValid ? (
                            <Button
                                onClick={handleTest}
                                disabled={!isValidFormat || isTesting}
                                className="flex-1"
                            >
                                {isTesting ? t('token_replace.testing') : t('token_replace.test')}
                            </Button>
                        ) : (
                            <Button
                                onClick={handleSave}
                                className="flex-1"
                            >
                                {t('token_replace.save')}
                            </Button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
