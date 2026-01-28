/**
 * T-434: Auth Token Storage
 * Centralized token management for localStorage persistence.
 * Token key: proxguard.auth.token
 */

const TOKEN_KEY = 'proxguard.auth.token';

/**
 * Get stored auth token
 */
export const getToken = (): string | null => {
    try {
        return localStorage.getItem(TOKEN_KEY);
    } catch {
        return null;
    }
};

/**
 * Save auth token to localStorage
 */
export const setToken = (token: string): void => {
    try {
        localStorage.setItem(TOKEN_KEY, token);
    } catch (e) {
        console.error('Failed to save token:', e);
    }
};

/**
 * Clear auth token (logout/disconnect)
 */
export const clearToken = (): void => {
    try {
        localStorage.removeItem(TOKEN_KEY);
    } catch (e) {
        console.error('Failed to clear token:', e);
    }
};

/**
 * Check if token exists
 */
export const hasToken = (): boolean => {
    return !!getToken();
};

/**
 * T-435: Replace token atomically
 */
export const replaceToken = (newToken: string): void => {
    setToken(newToken);
};

/**
 * T-435: Get masked token for display (never show full token)
 * Format: pg_live_****c92f (first 8 chars + **** + last 4 chars)
 */
export const getMaskedToken = (): string | null => {
    const token = getToken();
    if (!token) return null;

    if (token.length <= 12) {
        return '****' + token.slice(-4);
    }

    const prefix = token.slice(0, 8);
    const suffix = token.slice(-4);
    return `${prefix}****${suffix}`;
};
