/**
 * T-444: RBAC Role Definitions and Scope Mapping
 * 
 * Roles: Owner, Admin, Operator, Viewer, Billing
 * Each role maps to a set of scopes.
 */

export type Role = 'owner' | 'admin' | 'operator' | 'viewer' | 'billing';

export interface RoleDefinition {
    id: Role;
    label: string;
    description: string;
    scopes: string[];
}

/**
 * Role → Scopes mapping
 */
export const ROLE_SCOPES: Record<Role, string[]> = {
    owner: [
        'read:services',
        'read:releases',
        'read:audit',
        'write:runs',
        'write:releases',
        'manage:team',
        'manage:settings',
        'manage:billing',
        'delete:workspace',
    ],
    admin: [
        'read:services',
        'read:releases',
        'read:audit',
        'write:runs',
        'write:releases',
        'manage:team',
        'manage:settings',
    ],
    operator: [
        'read:services',
        'read:releases',
        'read:audit',
        'write:runs',
        'write:releases',
    ],
    viewer: [
        'read:services',
        'read:releases',
        'read:audit',
    ],
    billing: [
        'manage:billing',
    ],
};

/**
 * Role definitions for UI display
 */
export const ROLES: RoleDefinition[] = [
    {
        id: 'owner',
        label: 'Owner',
        description: 'Full access. Can delete workspace and transfer ownership.',
        scopes: ROLE_SCOPES.owner,
    },
    {
        id: 'admin',
        label: 'Admin',
        description: 'Manage team and settings. Cannot delete workspace.',
        scopes: ROLE_SCOPES.admin,
    },
    {
        id: 'operator',
        label: 'Operator',
        description: 'Deploy and manage services.',
        scopes: ROLE_SCOPES.operator,
    },
    {
        id: 'viewer',
        label: 'Viewer',
        description: 'Read-only access to services and audit.',
        scopes: ROLE_SCOPES.viewer,
    },
    {
        id: 'billing',
        label: 'Billing',
        description: 'Manage billing and payment methods only.',
        scopes: ROLE_SCOPES.billing,
    },
];

/**
 * Get scopes for a role
 */
export function getScopesForRole(role: Role): string[] {
    return ROLE_SCOPES[role] || [];
}

/**
 * Infer role from scopes (best match)
 */
export function inferRoleFromScopes(scopes: string[]): Role {
    const scopeSet = new Set(scopes);

    // Check from most privileged to least
    if (scopeSet.has('delete:workspace')) return 'owner';
    if (scopeSet.has('manage:team')) return 'admin';
    if (scopeSet.has('write:runs')) return 'operator';
    if (scopeSet.has('manage:billing') && !scopeSet.has('read:services')) return 'billing';
    return 'viewer';
}

/**
 * Check if role can manage team
 */
export function canManageTeam(role: Role): boolean {
    return role === 'owner' || role === 'admin';
}

/**
 * Check if role can change another role
 */
export function canChangeRole(actorRole: Role, targetRole: Role): boolean {
    // Owner can do anything
    if (actorRole === 'owner') return true;
    // Admin can assign non-owner roles
    if (actorRole === 'admin') return targetRole !== 'owner';
    // Others cannot change roles
    return false;
}
