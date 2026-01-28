import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/base/Button';
import { Profile, DEFAULT_ENDPOINTS, PROFILE_NAME_SUGGESTIONS } from '../../lib/profiles/types';
import { Shield, Eye, EyeOff, CheckCircle, AlertCircle, X, Server, Key, Tag } from 'lucide-react';

/**
 * T-436: Profile Form Modal
 * Create/Edit connection profile with test connection.
 */

interface ProfileFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (data: { name: string; endpointBaseUrl: string; token: string }) => void;
    existingProfile?: Profile | null;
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

export const ProfileFormModal: React.FC<ProfileFormModalProps> = ({
    isOpen,
    onClose,
    onSave,
    existingProfile,
}) => {
    const { t } = useTranslation();
    const isEditing = !!existingProfile;

    const [name, setName] = useState(existingProfile?.name || '');
    const [endpoint, setEndpoint] = useState(existingProfile?.endpointBaseUrl || DEFAULT_ENDPOINTS.local);
    const [token, setToken] = useState(existingProfile?.token || '');
    const [showToken, setShowToken] = useState(false);
    const [isTesting, setIsTesting] = useState(false);
    const [isValid, setIsValid] = useState<boolean | null>(null);
    const [error, setError] = useState<string | null>(null);

    const isValidForm = name.trim().length > 0 && endpoint.trim().length > 0 && token.length >= 8;

    const handleTest = async () => {
        if (!isValidForm) return;

        setIsTesting(true);
        setError(null);
        setIsValid(null);

        try {
            // Use the specified endpoint for testing
            const testUrl = `${endpoint.replace(/\/$/, '')}/api/v1/health`;
            const response = await fetch(testUrl, {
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
        onSave({ name: name.trim(), endpointBaseUrl: endpoint.trim(), token });
        handleClose();
    };

    const handleClose = () => {
        setName('');
        setEndpoint(DEFAULT_ENDPOINTS.local);
        setToken('');
        setShowToken(false);
        setIsValid(null);
        setError(null);
        onClose();
    };

    const handleNameSuggestion = (suggestion: string) => {
        setName(suggestion);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/50" onClick={handleClose} />

            {/* Modal */}
            <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 p-6 max-h-[90vh] overflow-y-auto">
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
                            {isEditing ? t('profiles.edit_connection') : t('profiles.create_connection')}
                        </h2>
                    </div>
                </div>

                {/* Form */}
                <div className="space-y-4">
                    {/* Profile Name */}
                    <div>
                        <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-2">
                            <Tag className="w-4 h-4" />
                            {t('profiles.name')}
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder={t('profiles.name_placeholder')}
                            className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                        />
                        {/* Quick suggestions */}
                        <div className="flex flex-wrap gap-2 mt-2">
                            {PROFILE_NAME_SUGGESTIONS.map((suggestion) => (
                                <button
                                    key={suggestion}
                                    type="button"
                                    onClick={() => handleNameSuggestion(suggestion)}
                                    className="text-xs px-2 py-1 bg-slate-100 hover:bg-slate-200 rounded-md text-slate-600 transition-colors"
                                >
                                    {suggestion}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Endpoint URL */}
                    <div>
                        <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-2">
                            <Server className="w-4 h-4" />
                            {t('profiles.endpoint')}
                        </label>
                        <input
                            type="text"
                            value={endpoint}
                            onChange={(e) => {
                                setEndpoint(e.target.value);
                                setIsValid(null);
                                setError(null);
                            }}
                            placeholder={t('profiles.endpoint_placeholder')}
                            className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors font-mono text-sm"
                        />
                    </div>

                    {/* Token */}
                    <div>
                        <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-2">
                            <Key className="w-4 h-4" />
                            {t('profiles.token')}
                        </label>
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
                                    <><EyeOff className="w-4 h-4" />{t('token.hide')}</>
                                ) : (
                                    <><Eye className="w-4 h-4" />{t('token.show')}</>
                                )}
                            </button>
                        </div>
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
                            <span>{t('profiles.test_success')}</span>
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
                                disabled={!isValidForm || isTesting}
                                className="flex-1"
                            >
                                {isTesting ? t('profiles.testing') : t('profiles.test_connection')}
                            </Button>
                        ) : (
                            <Button
                                onClick={handleSave}
                                className="flex-1"
                            >
                                {t('profiles.save_connection')}
                            </Button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
