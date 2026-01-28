/**
 * T-438: Capabilities derivation from scopes.
 * 
 * Maps scopes[] to a typed capabilities object for UI permission checks.
 */

export interface Capabilities {
    /** Can view services dashboard */
    canReadServices: boolean;
    /** Can view releases and runs */
    canReadReleases: boolean;
    /** Can view audit logs */
    canReadAudit: boolean;
    /** Can create simulation runs */
    canCreateRuns: boolean;
    /** Can create and submit releases */
    canCreateReleases: boolean;
    /** T-444: Can manage team members */
    canManageTeam: boolean;
    /** T-444: Can manage workspace settings */
    canManageSettings: boolean;
    /** Whether permissions are known (whoami succeeded) */
    isKnown: boolean;
}

/**
 * Derive capabilities from scopes array.
 * @param scopes - Array of scope strings from whoami, or null if unavailable
 * @returns Capabilities object
 */
export function deriveCapabilities(scopes: string[] | null): Capabilities {
    // If scopes unknown, assume all permissions (graceful degradation)
    if (scopes === null) {
        return {
            canReadServices: true,
            canReadReleases: true,
            canReadAudit: true,
            canCreateRuns: true,
            canCreateReleases: true,
            canManageTeam: true,
            canManageSettings: true,
            isKnown: false,
        };
    }

    const scopeSet = new Set(scopes);

    return {
        canReadServices: scopeSet.has('read:services'),
        canReadReleases: scopeSet.has('read:releases'),
        canReadAudit: scopeSet.has('read:audit'),
        canCreateRuns: scopeSet.has('write:runs'),
        canCreateReleases: scopeSet.has('write:releases'),
        canManageTeam: scopeSet.has('manage:team'),
        canManageSettings: scopeSet.has('manage:settings'),
        isKnown: true,
    };
}

/**
 * Check if a specific scope is present.
 */
export function hasScope(scopes: string[] | null, scope: string): boolean {
    if (scopes === null) return true; // Graceful degradation
    return scopes.includes(scope);
}

/**
 * Get missing scopes from required list.
 */
export function getMissingScopes(
    scopes: string[] | null,
    required: string[]
): string[] {
    if (scopes === null) return [];
    const scopeSet = new Set(scopes);
    return required.filter(s => !scopeSet.has(s));
}
