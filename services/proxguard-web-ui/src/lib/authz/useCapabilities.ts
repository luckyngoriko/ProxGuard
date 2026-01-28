/**
 * T-438: useCapabilities hook
 * 
 * Combines useWhoami with deriveCapabilities for easy permission checks in UI.
 */
import { useWhoami, getScopes } from '../whoami/useWhoami';
import { deriveCapabilities, Capabilities } from './capabilities';

export interface UseCapabilitiesResult {
    /** Derived capabilities */
    capabilities: Capabilities;
    /** Raw scopes array (null if unknown) */
    scopes: string[] | null;
    /** Whether whoami is loading */
    isLoading: boolean;
    /** Whether whoami is enabled */
    isEnabled: boolean;
    /** Whether we have known permissions */
    isKnown: boolean;
}

export function useCapabilities(): UseCapabilitiesResult {
    const whoami = useWhoami();

    // If disabled, return permissive defaults
    if (whoami.status === 'disabled') {
        return {
            capabilities: deriveCapabilities(null),
            scopes: null,
            isLoading: false,
            isEnabled: false,
            isKnown: false,
        };
    }

    // If loading
    if (whoami.status === 'loading') {
        return {
            capabilities: deriveCapabilities(null),
            scopes: null,
            isLoading: true,
            isEnabled: true,
            isKnown: false,
        };
    }

    // If success
    if (whoami.status === 'success') {
        const scopes = getScopes(whoami);
        return {
            capabilities: deriveCapabilities(scopes),
            scopes,
            isLoading: false,
            isEnabled: true,
            isKnown: true,
        };
    }

    // Error states - return permissive defaults but mark as known=false
    return {
        capabilities: deriveCapabilities(null),
        scopes: null,
        isLoading: false,
        isEnabled: true,
        isKnown: false,
    };
}

/**
 * Check if an API error is a 403 insufficient_scope error.
 */
export function isInsufficientScopeError(error: unknown): boolean {
    if (!error || typeof error !== 'object') return false;

    const err = error as { response?: { status?: number; data?: { detail?: { error?: { code?: string } } } } };

    if (err.response?.status === 403) {
        const code = err.response?.data?.detail?.error?.code;
        return code === 'insufficient_scope';
    }

    return false;
}
