/**
 * T-438: useWhoami hook for identity and permissions.
 * 
 * Only enabled when VITE_WHOAMI_ENABLED=true.
 * Caches per profile.id + endpoint.
 */
import { useQuery } from '@tanstack/react-query';
import { useProfileStore } from '../profiles/profileStore';
import type { WhoamiResponse, WhoamiResult } from './types';

const WHOAMI_ENABLED = import.meta.env.VITE_WHOAMI_ENABLED === 'true';

async function fetchWhoami(endpoint: string, token: string): Promise<WhoamiResponse> {
    const response = await fetch(`${endpoint}/api/v1/whoami`, {
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
        },
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const error = new Error('Whoami failed') as Error & {
            status: number;
            data: unknown;
        };
        error.status = response.status;
        error.data = errorData;
        throw error;
    }

    return response.json();
}

export function useWhoami(): WhoamiResult {
    const getActiveProfile = useProfileStore(state => state.getActiveProfile);
    const activeProfile = getActiveProfile();

    const query = useQuery({
        queryKey: ['whoami', activeProfile?.id, activeProfile?.endpointBaseUrl],
        queryFn: () => {
            if (!activeProfile) {
                throw new Error('No active profile');
            }
            return fetchWhoami(activeProfile.endpointBaseUrl, activeProfile.token);
        },
        enabled: WHOAMI_ENABLED && !!activeProfile,
        staleTime: 5 * 60 * 1000, // 5 minutes
        retry: false, // Don't retry on auth errors
    });

    // Feature disabled
    if (!WHOAMI_ENABLED) {
        return { status: 'disabled' };
    }

    // No active profile
    if (!activeProfile) {
        return { status: 'unavailable', message: 'No active profile' };
    }

    // Loading
    if (query.isLoading) {
        return { status: 'loading' };
    }

    // Error handling
    if (query.error) {
        const err = query.error as Error & { status?: number; data?: unknown };

        if (err.status === 401) {
            return {
                status: 'unauthorized',
                error: {
                    error: {
                        code: 'invalid_token',
                        message_key: 'errors.whoami_access_denied',
                        hint: 'Token is invalid or expired.',
                    },
                },
            };
        }

        if (err.status === 403) {
            return {
                status: 'forbidden',
                error: {
                    error: {
                        code: 'forbidden',
                        message_key: 'errors.whoami_access_denied',
                        hint: 'Token does not have sufficient permissions.',
                    },
                },
            };
        }

        return {
            status: 'unavailable',
            message: err.message || 'Failed to fetch identity',
        };
    }

    // Success
    if (query.data) {
        return {
            status: 'success',
            data: query.data,
        };
    }

    return { status: 'loading' };
}

/**
 * Get scopes from whoami result, or empty array if unavailable.
 */
export function getScopes(result: WhoamiResult): string[] {
    if (result.status === 'success') {
        return result.data.scopes;
    }
    return [];
}

/**
 * T-439: Get whoami data safely, or null if unavailable.
 */
export function getWhoamiData(result: WhoamiResult): WhoamiResponse | null {
    if (result.status === 'success') {
        return result.data;
    }
    return null;
}

