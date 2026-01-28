import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Users, Mail, Shield, MoreVertical, Trash2 } from 'lucide-react';
import { Button } from '../../components/base/Button';
import { useCapabilities } from '../../lib/authz/useCapabilities';
import { ROLES, Role, canChangeRole } from '../../lib/authz/roles';

interface TeamMember {
    id: string;
    email: string;
    name: string;
    role: Role;
    joinedAt: string;
}

interface PendingInvite {
    id: string;
    email: string;
    role: Role;
    sentAt: string;
    expiresAt: string;
}

// Mock data - would come from API
const MOCK_MEMBERS: TeamMember[] = [
    { id: '1', email: 'owner@example.com', name: 'Lachezar', role: 'owner', joinedAt: '2024-01-01' },
    { id: '2', email: 'admin@example.com', name: 'Admin User', role: 'admin', joinedAt: '2024-06-15' },
    { id: '3', email: 'dev@example.com', name: 'Developer', role: 'operator', joinedAt: '2024-09-01' },
];

const MOCK_INVITES: PendingInvite[] = [
    { id: 'inv1', email: 'new@example.com', role: 'viewer', sentAt: '2026-01-27', expiresAt: '2026-02-03' },
];

export const TeamScreen: React.FC = () => {
    const { t } = useTranslation();
    const { capabilities } = useCapabilities();
    const [showInviteModal, setShowInviteModal] = useState(false);
    const [members] = useState<TeamMember[]>(MOCK_MEMBERS);
    const [invites] = useState<PendingInvite[]>(MOCK_INVITES);

    const canManage = capabilities.canManageTeam;
    const currentRole: Role = 'owner'; // Would come from auth context

    return (
        <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-8">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                        <Users className="w-6 h-6 text-primary" />
                        {t('team.title')}
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">{t('team.subtitle')}</p>
                </div>
                {canManage && (
                    <Button onClick={() => setShowInviteModal(true)} className="flex items-center gap-2">
                        <Mail className="w-4 h-4" />
                        {t('team.invite_member')}
                    </Button>
                )}
            </div>

            {/* Members List */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-100 bg-slate-50">
                    <h2 className="text-sm font-semibold text-slate-700">{t('team.members')} ({members.length})</h2>
                </div>
                <div className="divide-y divide-slate-100">
                    {members.map(member => {
                        const roleInfo = ROLES.find(r => r.id === member.role);
                        const canEdit = canManage && canChangeRole(currentRole, member.role);

                        return (
                            <div key={member.id} className="p-4 flex items-center justify-between hover:bg-slate-50">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                                        <span className="text-primary font-semibold">
                                            {member.name.charAt(0).toUpperCase()}
                                        </span>
                                    </div>
                                    <div>
                                        <p className="font-medium text-slate-900">{member.name}</p>
                                        <p className="text-xs text-slate-500">{member.email}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${member.role === 'owner' ? 'bg-amber-100 text-amber-700' :
                                        member.role === 'admin' ? 'bg-blue-100 text-blue-700' :
                                            member.role === 'operator' ? 'bg-green-100 text-green-700' :
                                                member.role === 'billing' ? 'bg-purple-100 text-purple-700' :
                                                    'bg-slate-100 text-slate-600'
                                        }`}>
                                        <Shield className="w-3 h-3 inline mr-1" />
                                        {roleInfo?.label || member.role}
                                    </span>
                                    {canEdit && member.role !== 'owner' && (
                                        <button className="p-1 text-slate-400 hover:text-slate-600 rounded">
                                            <MoreVertical className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Pending Invites */}
            {canManage && invites.length > 0 && (
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                    <div className="p-4 border-b border-slate-100 bg-slate-50">
                        <h2 className="text-sm font-semibold text-slate-700">{t('team.pending_invites')} ({invites.length})</h2>
                    </div>
                    <div className="divide-y divide-slate-100">
                        {invites.map(invite => {
                            const roleInfo = ROLES.find(r => r.id === invite.role);
                            return (
                                <div key={invite.id} className="p-4 flex items-center justify-between hover:bg-slate-50">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center">
                                            <Mail className="w-4 h-4 text-slate-400" />
                                        </div>
                                        <div>
                                            <p className="font-medium text-slate-900">{invite.email}</p>
                                            <p className="text-xs text-slate-500">
                                                {t('team.expires')}: {invite.expiresAt}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="text-xs px-2 py-1 rounded-full bg-slate-100 text-slate-600">
                                            {roleInfo?.label || invite.role}
                                        </span>
                                        <button className="p-1 text-red-400 hover:text-red-600 rounded">
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Invite Modal (placeholder) */}
            {showInviteModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl p-6 w-full max-w-md">
                        <h3 className="text-lg font-bold mb-4">{t('team.invite_member')}</h3>
                        <input
                            type="email"
                            placeholder={t('team.email_placeholder')}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg mb-4"
                        />
                        <select className="w-full px-3 py-2 border border-slate-300 rounded-lg mb-4">
                            {ROLES.filter(r => r.id !== 'owner').map(role => (
                                <option key={role.id} value={role.id}>{role.label}</option>
                            ))}
                        </select>
                        <div className="flex justify-end gap-3">
                            <Button variant="ghost" onClick={() => setShowInviteModal(false)}>
                                {t('common.cancel')}
                            </Button>
                            <Button onClick={() => setShowInviteModal(false)}>
                                {t('team.send_invite')}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
