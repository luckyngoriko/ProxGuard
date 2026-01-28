import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ProfileFormModal } from '../profiles/ProfileFormModal';
import { ManagedBootstrapFlow } from './ManagedBootstrapFlow';
import { useProfileStore } from '../../lib/profiles/profileStore';
import { Shield, HelpCircle, Key, Lock, Link2, Server } from 'lucide-react';
import { Button } from '../../components/base/Button';
import { useToast } from '../../components/base/Toast';

/**
 * T-436: Updated Onboarding Page
 * First-time experience with profile creation.
 * Human-friendly, calm, non-technical language.
 */

interface OnboardingPageProps {
    onConnect?: () => void;
}

export const OnboardingPage: React.FC<OnboardingPageProps> = ({ onConnect }) => {
    const { t } = useTranslation();
    const { showToast } = useToast();
    const { upsert, setActive, profiles } = useProfileStore();

    const [showProfileForm, setShowProfileForm] = useState(false);
    const [showProfilePicker, setShowProfilePicker] = useState(false);
    const [showManagedFlow, setShowManagedFlow] = useState(false);

    const handleCreateProfile = (data: { name: string; endpointBaseUrl: string; token: string }) => {
        const profile = upsert(data);
        setActive(profile.id);
        showToast(t('profiles.created'), 'success');
        onConnect?.();
    };

    const handleSelectExisting = (profileId: string) => {
        setActive(profileId);
        showToast(t('profiles.switched', { name: profiles.find(p => p.id === profileId)?.name }), 'success');
        onConnect?.();
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
            {/* Header */}
            <header className="bg-white border-b border-slate-200 h-16 flex items-center px-6">
                <div className="flex items-center gap-2">
                    <Shield className="w-6 h-6 text-primary" />
                    <h1 className="text-xl font-bold text-slate-800">ProxGuard</h1>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-6xl mx-auto py-12 px-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">

                    {/* Left Column: Welcome + Info */}
                    <div className="space-y-8">
                        {/* Hero */}
                        <div className="space-y-4">
                            <h1 className="text-4xl lg:text-5xl font-bold text-slate-900 leading-tight">
                                {t('onboarding.title')}
                            </h1>
                            <p className="text-xl text-slate-600">
                                {t('onboarding.subtitle')}
                            </p>
                        </div>

                        {/* Info Cards */}
                        <div className="space-y-4">
                            {/* What is ProxGuard */}
                            <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
                                <div className="flex items-start gap-4">
                                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                        <HelpCircle className="w-5 h-5 text-blue-600" />
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-slate-800 mb-1">
                                            {t('onboarding.what.title')}
                                        </h3>
                                        <p className="text-sm text-slate-600 leading-relaxed">
                                            {t('onboarding.what.body')}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Why Token */}
                            <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
                                <div className="flex items-start gap-4">
                                    <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                        <Key className="w-5 h-5 text-amber-600" />
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-slate-800 mb-1">
                                            {t('onboarding.why_token.title')}
                                        </h3>
                                        <p className="text-sm text-slate-600 leading-relaxed">
                                            {t('onboarding.why_token.body')}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Where to Get Token */}
                            <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
                                <div className="flex items-start gap-4">
                                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                        <Lock className="w-5 h-5 text-green-600" />
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-slate-800 mb-1">
                                            {t('onboarding.where_token.title')}
                                        </h3>
                                        <p className="text-sm text-slate-600 leading-relaxed">
                                            {t('onboarding.where_token.body')}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Privacy Note */}
                        <p className="text-xs text-slate-400 flex items-center gap-2">
                            <Lock className="w-3 h-3" />
                            {t('onboarding.privacy')}
                        </p>
                    </div>

                    {/* Right Column: Connection Actions */}
                    <div className="lg:sticky lg:top-8">
                        <div className="bg-white rounded-xl p-8 border border-slate-200 shadow-lg text-center">
                            <div className="w-16 h-16 bg-gradient-to-br from-primary/10 to-primary/5 rounded-2xl flex items-center justify-center mx-auto mb-6">
                                <Shield className="w-8 h-8 text-primary" />
                            </div>
                            <h2 className="text-xl font-semibold text-slate-800 mb-2">
                                {t('onboarding_v2.title')}
                            </h2>
                            <p className="text-sm text-slate-500 mb-6">
                                {t('onboarding_v2.subtitle')}
                            </p>

                            <div className="space-y-3">
                                <Button
                                    onClick={() => setShowProfileForm(true)}
                                    className="w-full"
                                >
                                    {t('onboarding_v2.cta_create')}
                                </Button>

                                {/* T-441: Managed Mode CTA */}
                                <Button
                                    variant="outline"
                                    onClick={() => setShowManagedFlow(true)}
                                    className="w-full"
                                >
                                    <Server className="w-4 h-4 mr-2" />
                                    {t('managed.onboarding.cta')}
                                </Button>

                                {profiles.length > 0 && (
                                    <Button
                                        variant="secondary"
                                        onClick={() => setShowProfilePicker(true)}
                                        className="w-full"
                                    >
                                        <Link2 className="w-4 h-4 mr-2" />
                                        {t('onboarding_v2.cta_existing')}
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            {/* Profile Form Modal */}
            <ProfileFormModal
                isOpen={showProfileForm}
                onClose={() => setShowProfileForm(false)}
                onSave={handleCreateProfile}
            />

            {/* Profile Picker (simple modal for existing profiles) */}
            {showProfilePicker && profiles.length > 0 && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    <div className="absolute inset-0 bg-black/50" onClick={() => setShowProfilePicker(false)} />
                    <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md mx-4 p-6">
                        <h2 className="text-lg font-semibold text-slate-800 mb-4">
                            {t('onboarding_v2.select_profile')}
                        </h2>
                        <div className="space-y-2 max-h-64 overflow-y-auto">
                            {profiles.map((profile) => (
                                <button
                                    key={profile.id}
                                    onClick={() => {
                                        handleSelectExisting(profile.id);
                                        setShowProfilePicker(false);
                                    }}
                                    className="w-full text-left p-4 bg-slate-50 hover:bg-slate-100 rounded-lg transition-colors"
                                >
                                    <div className="font-medium text-slate-800">{profile.name}</div>
                                    <div className="text-xs text-slate-500 font-mono truncate">{profile.endpointBaseUrl}</div>
                                </button>
                            ))}
                        </div>
                        <Button
                            variant="secondary"
                            onClick={() => setShowProfilePicker(false)}
                            className="w-full mt-4"
                        >
                            {t('danger.modal.cancel')}
                        </Button>
                    </div>
                </div>
            )}

            {/* T-441: Managed Bootstrap Flow Modal */}
            {showManagedFlow && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    <div className="absolute inset-0 bg-black/50" onClick={() => setShowManagedFlow(false)} />
                    <div className="relative">
                        <ManagedBootstrapFlow
                            onComplete={onConnect}
                            onCancel={() => setShowManagedFlow(false)}
                        />
                    </div>
                </div>
            )}
        </div>
    );
};
