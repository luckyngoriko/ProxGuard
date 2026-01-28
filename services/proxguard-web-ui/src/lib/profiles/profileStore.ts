/**
 * T-436: Profile Store (Zustand)
 * Global state management for environment profiles.
 */

import { create } from 'zustand';
import { Profile, generateProfileId } from './types';
import {
    loadProfiles,
    saveProfiles,
    loadActiveId,
    saveActiveId,
    migrateFromLegacy,
} from './storage';

interface ProfileStore {
    profiles: Profile[];
    activeId: string | null;

    // Computed
    getActiveProfile: () => Profile | null;
    hasProfiles: () => boolean;

    // Actions
    initialize: () => void;
    setActive: (id: string) => void;
    upsert: (profile: Omit<Profile, 'id' | 'createdAt' | 'lastUsedAt'> & { id?: string }) => Profile;
    remove: (id: string) => boolean;
    disconnect: () => void;
    updateLastUsed: (id: string) => void;
}

export const useProfileStore = create<ProfileStore>((set, get) => ({
    profiles: [],
    activeId: null,

    getActiveProfile: () => {
        const { profiles, activeId } = get();
        if (!activeId) return null;
        return profiles.find(p => p.id === activeId) || null;
    },

    hasProfiles: () => {
        return get().profiles.length > 0;
    },

    initialize: () => {
        // Run migration first
        migrateFromLegacy();

        // Load state
        const profiles = loadProfiles();
        let activeId = loadActiveId();

        // Validate active ID exists in profiles
        if (activeId && !profiles.find(p => p.id === activeId)) {
            activeId = profiles.length > 0 ? profiles[0].id : null;
            saveActiveId(activeId);
        }

        set({ profiles, activeId });
    },

    setActive: (id: string) => {
        const { profiles } = get();
        const profile = profiles.find(p => p.id === id);
        if (!profile) return;

        // Update last used
        const now = new Date().toISOString();
        const updatedProfiles = profiles.map(p =>
            p.id === id ? { ...p, lastUsedAt: now } : p
        );

        saveProfiles(updatedProfiles);
        saveActiveId(id);
        set({ profiles: updatedProfiles, activeId: id });
    },

    upsert: (data) => {
        const { profiles } = get();
        const now = new Date().toISOString();

        let profile: Profile;
        let updatedProfiles: Profile[];

        if (data.id) {
            // Update existing
            const existing = profiles.find(p => p.id === data.id);
            if (existing) {
                profile = {
                    ...existing,
                    name: data.name,
                    endpointBaseUrl: data.endpointBaseUrl,
                    token: data.token,
                    lastUsedAt: now,
                };
                updatedProfiles = profiles.map(p => p.id === data.id ? profile : p);
            } else {
                // ID provided but not found, create new
                profile = {
                    id: data.id,
                    name: data.name,
                    endpointBaseUrl: data.endpointBaseUrl,
                    token: data.token,
                    createdAt: now,
                    lastUsedAt: now,
                };
                updatedProfiles = [...profiles, profile];
            }
        } else {
            // Create new
            profile = {
                id: generateProfileId(),
                name: data.name,
                endpointBaseUrl: data.endpointBaseUrl,
                token: data.token,
                createdAt: now,
                lastUsedAt: now,
            };
            updatedProfiles = [...profiles, profile];
        }

        saveProfiles(updatedProfiles);
        set({ profiles: updatedProfiles });

        return profile;
    },

    remove: (id: string) => {
        const { profiles, activeId } = get();
        const updatedProfiles = profiles.filter(p => p.id !== id);

        if (updatedProfiles.length === profiles.length) {
            return false; // Not found
        }

        saveProfiles(updatedProfiles);

        // If we deleted the active profile, clear it or set to first remaining
        let newActiveId = activeId;
        if (activeId === id) {
            newActiveId = updatedProfiles.length > 0 ? updatedProfiles[0].id : null;
            saveActiveId(newActiveId);
        }

        set({ profiles: updatedProfiles, activeId: newActiveId });
        return true;
    },

    disconnect: () => {
        saveActiveId(null);
        set({ activeId: null });
    },

    updateLastUsed: (id: string) => {
        const { profiles } = get();
        const now = new Date().toISOString();
        const updatedProfiles = profiles.map(p =>
            p.id === id ? { ...p, lastUsedAt: now } : p
        );
        saveProfiles(updatedProfiles);
        set({ profiles: updatedProfiles });
    },
}));

/**
 * Get active profile token (for API client)
 * This is a non-reactive getter for use outside React
 */
export const getActiveToken = (): string | null => {
    const state = useProfileStore.getState();
    const profile = state.getActiveProfile();
    return profile?.token || null;
};

/**
 * Get active profile endpoint (for API client)
 * This is a non-reactive getter for use outside React
 */
export const getActiveEndpoint = (): string | null => {
    const state = useProfileStore.getState();
    const profile = state.getActiveProfile();
    return profile?.endpointBaseUrl || null;
};
