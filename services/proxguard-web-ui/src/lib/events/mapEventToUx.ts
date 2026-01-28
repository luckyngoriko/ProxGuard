/**
 * T-440: Audit Event → UX State Mapper
 * 
 * Maps audit events from /audit endpoint to human-readable UX states.
 */

import { UxSeverity, SUPPORT_CODES } from '../errors/taxonomy';

/**
 * Audit event from backend
 */
export interface AuditEvent {
    ts: string;
    action: string;
    result: string;
    release_id?: string;
    actor?: string;
    details?: Record<string, unknown>;
}

/**
 * UX representation of an event
 */
export interface EventUx {
    severity: UxSeverity;
    titleKey: string;
    bodyKey: string;
    iconKey?: string;
    supportCode?: string;
    meta?: Record<string, unknown>;
}

/**
 * Map audit event to UX representation
 */
export function mapEventToUx(event: AuditEvent): EventUx {
    const { action, result, details } = event;
    const detail = details?.detail as string | undefined;
    const reason = details?.reason as string | undefined;

    // Apply actions
    if (action === 'apply') {
        if (result === 'ok') {
            // Successful apply
            if (detail === 'dns_changes_applied') {
                return {
                    severity: 'success',
                    titleKey: 'events.apply_ok.title',
                    bodyKey: 'events.apply_ok.body_dns',
                    iconKey: 'check',
                    supportCode: SUPPORT_CODES.APPLY_OK,
                };
            }
            if (detail === 'new_container') {
                return {
                    severity: 'success',
                    titleKey: 'events.apply_ok.title',
                    bodyKey: 'events.apply_ok.body_container',
                    iconKey: 'check',
                    supportCode: SUPPORT_CODES.APPLY_OK,
                };
            }
            return {
                severity: 'success',
                titleKey: 'events.apply_ok.title',
                bodyKey: 'events.apply_ok.body',
                iconKey: 'check',
                supportCode: SUPPORT_CODES.APPLY_OK,
            };
        }

        if (result === 'reject' || result === 'rejected') {
            // Policy block
            if (reason === 'policy_block' || detail === 'policy_block') {
                return {
                    severity: 'error',
                    titleKey: 'events.policy_block.title',
                    bodyKey: 'events.policy_block.body',
                    iconKey: 'shield-x',
                    supportCode: SUPPORT_CODES.APPLY_REJECT_POLICY,
                    meta: { reason: details?.policy_reason },
                };
            }

            // Integrity rejection
            if (reason === 'integrity_check' || detail === 'integrity_reject') {
                return {
                    severity: 'error',
                    titleKey: 'events.integrity_reject.title',
                    bodyKey: 'events.integrity_reject.body',
                    iconKey: 'shield-x',
                    supportCode: SUPPORT_CODES.APPLY_REJECT_INTEGRITY,
                };
            }

            // Generic rejection
            return {
                severity: 'error',
                titleKey: 'events.apply_reject.title',
                bodyKey: 'events.apply_reject.body',
                iconKey: 'x-circle',
                supportCode: SUPPORT_CODES.APPLY_REJECT_POLICY,
                meta: { reason },
            };
        }

        if (result === 'failed') {
            // Image pull error
            if (detail === 'image_pull_error') {
                return {
                    severity: 'error',
                    titleKey: 'events.apply_failed.title',
                    bodyKey: 'events.apply_failed.body_image',
                    iconKey: 'x-circle',
                    supportCode: SUPPORT_CODES.APPLY_FAILED,
                };
            }

            return {
                severity: 'error',
                titleKey: 'events.apply_failed.title',
                bodyKey: 'events.apply_failed.body',
                iconKey: 'x-circle',
                supportCode: SUPPORT_CODES.APPLY_FAILED,
                meta: { detail },
            };
        }
    }

    // Health check events
    if (action === 'health_check') {
        if (result === 'ok' || result === 'passed') {
            return {
                severity: 'success',
                titleKey: 'events.health_ok.title',
                bodyKey: 'events.health_ok.body',
                iconKey: 'heart-pulse',
            };
        }
        if (result === 'failed') {
            return {
                severity: 'warning',
                titleKey: 'events.health_failed.title',
                bodyKey: detail === 'timeout'
                    ? 'events.health_failed.body_timeout'
                    : 'events.health_failed.body',
                iconKey: 'heart-off',
            };
        }
    }

    // User actions
    if (action === 'user_action') {
        return {
            severity: 'info',
            titleKey: 'events.user_action.title',
            bodyKey: 'events.user_action.body',
            iconKey: 'user',
            meta: { result },
        };
    }

    // Simulation events
    if (action === 'simulation') {
        if (result === 'passed') {
            return {
                severity: 'success',
                titleKey: 'events.simulation_passed.title',
                bodyKey: 'events.simulation_passed.body',
                iconKey: 'check-circle',
            };
        }
        if (result === 'failed') {
            return {
                severity: 'error',
                titleKey: 'events.simulation_failed.title',
                bodyKey: 'events.simulation_failed.body',
                iconKey: 'x-circle',
            };
        }
    }

    // Unknown event - fallback
    return {
        severity: 'info',
        titleKey: 'events.unknown.title',
        bodyKey: 'events.unknown.body',
        iconKey: 'circle',
        supportCode: SUPPORT_CODES.UNKNOWN,
        meta: { action, result },
    };
}
