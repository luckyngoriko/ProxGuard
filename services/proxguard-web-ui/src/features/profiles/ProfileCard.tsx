import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../components/base/Card';
import { Badge } from '../../components/base/Badge';
import { Button } from '../../components/base/Button';
import { Profile, getMaskedToken } from '../../lib/profiles/types';
import { Server, Clock, CheckCircle, Pencil, Trash2, Play } from 'lucide-react';

/**
 * T-436: Profile Card
 * Displays a single connection profile.
 */

interface ProfileCardProps {
    profile: Profile;
    isActive: boolean;
    onUse: () => void;
    onEdit: () => void;
    onDelete: () => void;
}

const formatRelativeTime = (dateStr: string): string => {
    const date = new Date(dateStr);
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

export const ProfileCard: React.FC<ProfileCardProps> = ({
    profile,
    isActive,
    onUse,
    onEdit,
    onDelete,
}) => {
    const { t } = useTranslation();

    return (
        <Card className={`p-4 ${isActive ? 'ring-2 ring-primary ring-offset-2' : ''}`}>
            <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-slate-800 truncate">{profile.name}</h3>
                        {isActive && (
                            <Badge variant="success" className="flex-shrink-0">
                                <CheckCircle className="w-3 h-3 mr-1" />
                                {t('profiles.active')}
                            </Badge>
                        )}
                    </div>

                    <div className="flex items-center gap-1 text-sm text-slate-500 mb-2">
                        <Server className="w-3 h-3" />
                        <span className="font-mono text-xs truncate">{profile.endpointBaseUrl}</span>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-slate-400">
                        <span className="font-mono">{getMaskedToken(profile.token)}</span>
                        <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {t('profiles.last_used')}: {formatRelativeTime(profile.lastUsedAt)}
                        </span>
                    </div>
                </div>
            </div>

            <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-100">
                {!isActive && (
                    <Button variant="primary" size="sm" onClick={onUse}>
                        <Play className="w-3 h-3 mr-1" />
                        {t('profiles.use')}
                    </Button>
                )}
                <Button variant="ghost" size="sm" onClick={onEdit}>
                    <Pencil className="w-3 h-3 mr-1" />
                    {t('profiles.edit')}
                </Button>
                <Button variant="ghost" size="sm" onClick={onDelete} className="text-red-600 hover:text-red-700 hover:bg-red-50">
                    <Trash2 className="w-3 h-3 mr-1" />
                    {t('profiles.delete')}
                </Button>
            </div>
        </Card>
    );
};
