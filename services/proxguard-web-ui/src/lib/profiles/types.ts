/**
 * T-436/T-441: Profile Types
 * Environment profile data model for multi-environment support.
 */

export interface Profile {
    id: string;
    name: string;
    endpointBaseUrl: string;
    token: string;
    createdAt: string;  // ISO timestamp
    lastUsedAt: string; // ISO timestamp
    /** T-441: True if this workspace is managed by ProxGuard Agent */
    managed?: boolean;
}

export interface ProfilesState {
    profiles: Profile[];
    activeId: string | null;
}

/**
 * Generate a unique profile ID
 */
export const generateProfileId = (): string => {
    return `profile_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
};

/**
 * Get masked token for display (first 8 + **** + last 4)
 */
export const getMaskedToken = (token: string): string => {
    if (!token) return '••••••••';
    if (token.length <= 12) {
        return '****' + token.slice(-4);
    }
    return `${token.slice(0, 8)}****${token.slice(-4)}`;
};

/**
 * Default endpoint suggestions
 */
export const DEFAULT_ENDPOINTS = {
    local: 'http://localhost:8081',
    staging: 'https://staging-api.proxguard.io',
    production: 'https://api.proxguard.io',
};

/**
 * Default profile name suggestions
 */
export const PROFILE_NAME_SUGGESTIONS = ['Production', 'Staging', 'Local', 'Development'];
