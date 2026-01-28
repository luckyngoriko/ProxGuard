/**
 * T-439: Permission Copy Mapping
 * 
 * Maps actions and scopes to human-readable i18n message keys.
 */

export type PermissionAction =
    | 'read_services'
    | 'read_audit'
    | 'read_releases'
    | 'write_runs'
    | 'write_releases';

/**
 * Get i18n keys for a permission denial
 */
export function getPermissionMessage(action: PermissionAction): {
    titleKey: string;
    bodyKey: string;
} {
    return {
        titleKey: 'permissions.missing.title',
        bodyKey: `permissions.missing.body.${action}`,
    };
}

/**
 * Convert scope strings to human-readable labels
 */
export function getScopeLabel(scope: string): string {
    const labels: Record<string, string> = {
        'read:services': 'View services',
        'read:releases': 'View releases',
        'read:audit': 'View activity logs',
        'write:runs': 'Create simulations',
        'write:releases': 'Deploy releases',
    };
    return labels[scope] || scope;
}

/**
 * Format missing scopes as human-readable list
 */
export function formatMissingScopes(scopes: string[]): string {
    return scopes.map(getScopeLabel).join(', ');
}

/**
 * Get action description for support template
 */
export function getActionDescription(action: PermissionAction): string {
    const descriptions: Record<PermissionAction, string> = {
        'read_services': 'view the service dashboard',
        'read_audit': 'view activity logs',
        'read_releases': 'view releases',
        'write_runs': 'create a simulation',
        'write_releases': 'deploy a release',
    };
    return descriptions[action];
}
