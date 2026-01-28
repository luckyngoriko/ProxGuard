/**
 * T-436: Profile Storage
 * localStorage persistence for environment profiles.
 * Includes migration from legacy single-token storage.
 */

import { Profile, ProfilesState, generateProfileId } from './types';

const PROFILES_KEY = 'proxguard.profiles.v1';
const ACTIVE_ID_KEY = 'proxguard.profiles.activeId';
const LEGACY_TOKEN_KEY = 'proxguard.auth.token';

/**
 * Load profiles from localStorage
 */
export const loadProfiles = (): Profile[] => {
    try {
        const data = localStorage.getItem(PROFILES_KEY);
        if (!data) return [];
        return JSON.parse(data) as Profile[];
    } catch {
        return [];
    }
};

/**
 * Save profiles to localStorage
 */
export const saveProfiles = (profiles: Profile[]): void => {
    try {
        localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
    } catch (e) {
        console.error('Failed to save profiles:', e);
    }
};

/**
 * Load active profile ID
 */
export const loadActiveId = (): string | null => {
    try {
        return localStorage.getItem(ACTIVE_ID_KEY);
    } catch {
        return null;
    }
};

/**
 * Save active profile ID
 */
export const saveActiveId = (id: string | null): void => {
    try {
        if (id) {
            localStorage.setItem(ACTIVE_ID_KEY, id);
        } else {
            localStorage.removeItem(ACTIVE_ID_KEY);
        }
    } catch (e) {
        console.error('Failed to save active profile ID:', e);
    }
};

/**
 * Check if legacy token exists
 */
export const hasLegacyToken = (): boolean => {
    try {
        return !!localStorage.getItem(LEGACY_TOKEN_KEY);
    } catch {
        return false;
    }
};

/**
 * Get legacy token (for migration)
 */
export const getLegacyToken = (): string | null => {
    try {
        return localStorage.getItem(LEGACY_TOKEN_KEY);
    } catch {
        return null;
    }
};

/**
 * Migrate from legacy single-token to profiles system.
 * Creates a "Default" profile if legacy token exists and no profiles exist.
 * Returns true if migration was performed.
 */
export const migrateFromLegacy = (): boolean => {
    const profiles = loadProfiles();

    // Already have profiles, no migration needed
    if (profiles.length > 0) {
        return false;
    }

    const legacyToken = getLegacyToken();
    if (!legacyToken) {
        return false;
    }

    // Create default profile from legacy token
    const now = new Date().toISOString();
    const defaultProfile: Profile = {
        id: generateProfileId(),
        name: 'Default',
        endpointBaseUrl: window.location.origin, // Use current origin
        token: legacyToken,
        createdAt: now,
        lastUsedAt: now,
    };

    saveProfiles([defaultProfile]);
    saveActiveId(defaultProfile.id);

    // Note: We don't delete the legacy key for safety
    // It will just be ignored going forward

    return true;
};

/**
 * Clear all profile data (full disconnect)
 */
export const clearAllProfiles = (): void => {
    try {
        localStorage.removeItem(PROFILES_KEY);
        localStorage.removeItem(ACTIVE_ID_KEY);
    } catch (e) {
        console.error('Failed to clear profiles:', e);
    }
};

/**
 * Load full profiles state
 */
export const loadProfilesState = (): ProfilesState => {
    return {
        profiles: loadProfiles(),
        activeId: loadActiveId(),
    };
};
