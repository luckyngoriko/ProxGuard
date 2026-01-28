/**
 * T-440: Error Taxonomy Types
 * 
 * Unified error/state types for consistent UI handling.
 * All strings are i18n keys, never raw text.
 */

/**
 * Severity levels for visual styling (badge/toast/banner)
 */
export type UxSeverity = 'info' | 'success' | 'warning' | 'error';

/**
 * Error/state kinds - normalized from various sources
 */
export type UxKind =
    // Network/connectivity
    | 'network'
    | 'timeout'
    // Server errors
    | 'server'
    // Auth errors
    | 'unauthorized'
    | 'insufficient_scope'
    // API errors
    | 'not_found'
    | 'validation'
    | 'conflict'
    | 'rate_limited'
    // Runtime states
    | 'healthy'
    | 'degraded'
    | 'crashed'
    | 'provisioning'
    // Fallback
    | 'unknown';

/**
 * Recommended user action
 */
export type UxAction =
    | 'retry'
    | 'go_profiles'
    | 'request_access'
    | 'back'
    | 'wait'
    | 'refresh'
    | 'contact_support'
    | 'review_inputs'
    | 'none';

/**
 * Unified UX Issue - the output of all mappers
 */
export interface UxIssue {
    /** Error/state kind */
    kind: UxKind;
    /** Severity for styling */
    severity: UxSeverity;
    /** i18n key for title */
    titleKey: string;
    /** i18n key for body/description */
    bodyKey: string;
    /** Recommended action(s) */
    action?: UxAction;
    /** Stable support code for troubleshooting */
    supportCode?: string;
    /** Optional metadata for interpolation */
    meta?: Record<string, unknown>;
}

/**
 * Factory function to create UxIssue with defaults
 */
export function makeIssue(
    kind: UxKind,
    severity: UxSeverity,
    titleKey: string,
    bodyKey: string,
    action?: UxAction,
    supportCode?: string,
    meta?: Record<string, unknown>
): UxIssue {
    return {
        kind,
        severity,
        titleKey,
        bodyKey,
        ...(action && { action }),
        ...(supportCode && { supportCode }),
        ...(meta && { meta }),
    };
}

/**
 * Support code prefixes for stable error identification
 */
export const SUPPORT_CODES = {
    // Network/connectivity
    NETWORK: 'PG_NET_01',
    TIMEOUT: 'PG_NET_02',
    // Server
    SERVER: 'PG_SRV_01',
    // Auth
    UNAUTHORIZED: 'PG_AUTH_401',
    INSUFFICIENT_SCOPE: 'PG_AUTH_403_SCOPE',
    // API
    NOT_FOUND: 'PG_API_404',
    VALIDATION: 'PG_API_422',
    CONFLICT: 'PG_API_409',
    RATE_LIMITED: 'PG_API_429',
    // Events
    APPLY_OK: 'PG_EVT_APPLY_OK',
    APPLY_REJECT_POLICY: 'PG_EVT_APPLY_REJECT_POLICY',
    APPLY_REJECT_INTEGRITY: 'PG_EVT_APPLY_REJECT_INTEGRITY',
    APPLY_FAILED: 'PG_EVT_APPLY_FAILED',
    // Unknown
    UNKNOWN: 'PG_UNK_01',
} as const;
