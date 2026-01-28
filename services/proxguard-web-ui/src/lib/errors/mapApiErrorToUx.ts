/**
 * T-440: API Error → UX Issue Mapper
 * 
 * Maps HTTP errors, fetch errors, and generic errors to UxIssue.
 * Works with fetch, axios, and openapi-generated clients.
 */

import { UxIssue, makeIssue, SUPPORT_CODES } from './taxonomy';

/**
 * Extended error type that may have status and data
 */
interface ApiError extends Error {
    status?: number;
    response?: {
        status?: number;
        data?: unknown;
    };
    data?: unknown;
    code?: string;
}

/**
 * Backend error payload structure (from T-438)
 */
interface BackendErrorPayload {
    error?: {
        code?: string;
        message_key?: string;
        required?: string[];
        present?: string[];
        missing?: string[];
        hint?: string;
    };
}

/**
 * Extract HTTP status from various error shapes
 */
function getStatus(error: unknown): number | undefined {
    if (!error || typeof error !== 'object') return undefined;
    const e = error as ApiError;
    return e.status ?? e.response?.status;
}

/**
 * Extract error payload (body) from various shapes
 */
function getPayload(error: unknown): BackendErrorPayload | undefined {
    if (!error || typeof error !== 'object') return undefined;
    const e = error as ApiError;
    return (e.data ?? e.response?.data) as BackendErrorPayload | undefined;
}

/**
 * Check if error is a network/connectivity error
 */
function isNetworkError(error: unknown): boolean {
    if (!error) return false;

    // TypeError from fetch for network failures
    if (error instanceof TypeError && error.message.includes('fetch')) {
        return true;
    }

    // Check error message patterns
    if (error instanceof Error) {
        const msg = error.message.toLowerCase();
        if (
            msg.includes('network') ||
            msg.includes('failed to fetch') ||
            msg.includes('net::') ||
            msg.includes('econnrefused') ||
            msg.includes('enotfound')
        ) {
            return true;
        }
    }

    return false;
}

/**
 * Check if error is a timeout
 */
function isTimeoutError(error: unknown): boolean {
    if (!error) return false;
    if (error instanceof Error) {
        const msg = error.message.toLowerCase();
        return msg.includes('timeout') || msg.includes('timed out');
    }
    return false;
}

/**
 * Map API/fetch/network error to UxIssue
 */
export function mapApiErrorToUx(error: unknown): UxIssue {
    // Network errors (no response)
    if (isNetworkError(error)) {
        return makeIssue(
            'network',
            'error',
            'errors.network.title',
            'errors.network.body',
            'retry',
            SUPPORT_CODES.NETWORK
        );
    }

    // Timeout
    if (isTimeoutError(error)) {
        return makeIssue(
            'timeout',
            'error',
            'errors.timeout.title',
            'errors.timeout.body',
            'retry',
            SUPPORT_CODES.TIMEOUT
        );
    }

    // HTTP status-based mapping
    const status = getStatus(error);
    const payload = getPayload(error);

    if (status) {
        // 401 Unauthorized
        if (status === 401) {
            return makeIssue(
                'unauthorized',
                'error',
                'auth.unauthorized.title',
                'auth.unauthorized.body',
                'go_profiles',
                SUPPORT_CODES.UNAUTHORIZED
            );
        }

        // 403 Forbidden
        if (status === 403) {
            const code = payload?.error?.code;
            const missing = payload?.error?.missing || [];

            if (code === 'insufficient_scope') {
                return makeIssue(
                    'insufficient_scope',
                    'warning',
                    'auth.insufficient_scope.title',
                    'auth.insufficient_scope.body',
                    'request_access',
                    SUPPORT_CODES.INSUFFICIENT_SCOPE,
                    { missing }
                );
            }

            // Generic 403
            return makeIssue(
                'unauthorized',
                'error',
                'auth.unauthorized.title',
                'auth.unauthorized.body',
                'go_profiles',
                SUPPORT_CODES.UNAUTHORIZED
            );
        }

        // 404 Not Found
        if (status === 404) {
            return makeIssue(
                'not_found',
                'warning',
                'errors.not_found.title',
                'errors.not_found.body',
                'back',
                SUPPORT_CODES.NOT_FOUND
            );
        }

        // 409 Conflict
        if (status === 409) {
            return makeIssue(
                'conflict',
                'warning',
                'errors.conflict.title',
                'errors.conflict.body',
                'refresh',
                SUPPORT_CODES.CONFLICT
            );
        }

        // 422/400 Validation
        if (status === 422 || status === 400) {
            return makeIssue(
                'validation',
                'warning',
                'errors.validation.title',
                'errors.validation.body',
                'review_inputs',
                SUPPORT_CODES.VALIDATION,
                { details: payload?.error?.hint }
            );
        }

        // 429 Rate Limited
        if (status === 429) {
            return makeIssue(
                'rate_limited',
                'warning',
                'errors.rate_limited.title',
                'errors.rate_limited.body',
                'wait',
                SUPPORT_CODES.RATE_LIMITED
            );
        }

        // 5xx Server Error
        if (status >= 500) {
            return makeIssue(
                'server',
                'error',
                'errors.server.title',
                'errors.server.body',
                'retry',
                SUPPORT_CODES.SERVER
            );
        }
    }

    // Unknown error
    return makeIssue(
        'unknown',
        'error',
        'errors.unknown.title',
        'errors.unknown.body',
        'retry',
        SUPPORT_CODES.UNKNOWN
    );
}

/**
 * Check if an error is specifically an insufficient_scope error
 * (For compatibility with existing code)
 */
export function isInsufficientScopeError(error: unknown): boolean {
    const status = getStatus(error);
    const payload = getPayload(error);
    return status === 403 && payload?.error?.code === 'insufficient_scope';
}
