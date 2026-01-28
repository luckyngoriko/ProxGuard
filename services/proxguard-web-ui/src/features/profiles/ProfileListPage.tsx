import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ProfileCard } from './ProfileCard';
import { ProfileFormModal } from './ProfileFormModal';
import { ConfirmModal } from '../../components/base/ConfirmModal';
import { Button } from '../../components/base/Button';
import { useToast } from '../../components/base/Toast';
import { useProfileStore } from '../../lib/profiles/profileStore';
import { Profile } from '../../lib/profiles/types';
import { Link2, Plus, ArrowLeft } from 'lucide-react';

/**
 * T-436: Profile List Page
 * Manage all connection profiles.
 */

export const ProfileListPage: React.FC = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { showToast } = useToast();

    const { profiles, activeId, setActive, upsert, remove, disconnect } = useProfileStore();

    const [showFormModal, setShowFormModal] = useState(false);
    const [editingProfile, setEditingProfile] = useState<Profile | null>(null);
    const [deletingProfile, setDeletingProfile] = useState<Profile | null>(null);

    const handleCreateNew = () => {
        setEditingProfile(null);
        setShowFormModal(true);
    };

    const handleEdit = (profile: Profile) => {
        setEditingProfile(profile);
        setShowFormModal(true);
    };

    const handleSave = (data: { name: string; endpointBaseUrl: string; token: string }) => {
        const profile = upsert({
            id: editingProfile?.id,
            ...data,
        });

        if (editingProfile) {
            showToast(t('profiles.updated'), 'success');
        } else {
            showToast(t('profiles.created'), 'success');
            // Auto-select new profile if none active
            if (!activeId) {
                setActive(profile.id);
            }
        }

        setShowFormModal(false);
        setEditingProfile(null);
    };

    const handleUse = (profile: Profile) => {
        setActive(profile.id);
        showToast(t('profiles.switched', { name: profile.name }), 'success');
    };

    const handleDeleteRequest = (profile: Profile) => {
        setDeletingProfile(profile);
    };

    const handleDeleteConfirm = () => {
        if (!deletingProfile) return;

        const isLast = profiles.length === 1;

        remove(deletingProfile.id);
        showToast(t('profiles.deleted'), 'info');

        if (isLast) {
            disconnect();
            navigate('/');
        }

        setDeletingProfile(null);
    };

    const isLastProfile = profiles.length === 1;

    return (
        <div className="max-w-2xl mx-auto px-6 py-8">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => navigate(-1)}
                        className="w-10 h-10 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center justify-center transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5 text-slate-600" />
                    </button>
                    <div className="w-12 h-12 bg-gradient-to-br from-slate-100 to-slate-50 rounded-xl flex items-center justify-center">
                        <Link2 className="w-6 h-6 text-slate-600" />
                    </div>
                    <h1 className="text-2xl font-bold text-slate-800">
                        {t('profiles.title')}
                    </h1>
                </div>
                <Button onClick={handleCreateNew}>
                    <Plus className="w-4 h-4 mr-2" />
                    {t('profiles.add')}
                </Button>
            </div>

            {/* Profile List */}
            {profiles.length > 0 ? (
                <div className="space-y-4">
                    {profiles.map((profile) => (
                        <ProfileCard
                            key={profile.id}
                            profile={profile}
                            isActive={profile.id === activeId}
                            onUse={() => handleUse(profile)}
                            onEdit={() => handleEdit(profile)}
                            onDelete={() => handleDeleteRequest(profile)}
                        />
                    ))}
                </div>
            ) : (
                <div className="text-center py-12 text-slate-500">
                    <Link2 className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                    <p className="mb-4">{t('profiles.empty')}</p>
                    <Button onClick={handleCreateNew}>
                        <Plus className="w-4 h-4 mr-2" />
                        {t('profiles.add')}
                    </Button>
                </div>
            )}

            {/* Form Modal */}
            <ProfileFormModal
                isOpen={showFormModal}
                onClose={() => {
                    setShowFormModal(false);
                    setEditingProfile(null);
                }}
                onSave={handleSave}
                existingProfile={editingProfile}
            />

            {/* Delete Confirmation */}
            <ConfirmModal
                isOpen={!!deletingProfile}
                title={t('profiles.delete_confirm_title')}
                body={
                    isLastProfile
                        ? t('profiles.delete_last_warning')
                        : t('profiles.delete_confirm_body', { name: deletingProfile?.name })
                }
                confirmLabel={t('profiles.delete')}
                cancelLabel={t('danger.modal.cancel')}
                danger={true}
                onConfirm={handleDeleteConfirm}
                onCancel={() => setDeletingProfile(null)}
            />
        </div>
    );
};
