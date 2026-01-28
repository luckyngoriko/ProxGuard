/**
 * T-440: Support Request Builder
 * 
 * Generates clipboard-ready support request text.
 * ❌ Never includes tokens or sensitive headers.
 */

import { UxIssue } from '../errors/taxonomy';

export interface SupportRequestContext {
    /** The UX issue triggering the request */
    issue?: UxIssue;
    /** Active profile endpoint */
    endpoint?: string;
    /** Workspace ID from whoami */
    workspaceId?: string | null;
    /** Scopes from whoami */
    scopes?: string[];
    /** Related release ID */
    releaseId?: string;
    /** Related service ID */
    serviceId?: string;
    /** Current page/route */
    currentPage?: string;
}

/**
 * Build a support request string for clipboard
 */
export function buildSupportRequest(context: SupportRequestContext): string {
    const timestamp = new Date().toISOString();
    const lines: string[] = [];

    lines.push('--- ProxGuard Support Request ---');
    lines.push('');

    // Issue details
    if (context.issue) {
        lines.push(`Issue: ${context.issue.kind}`);
        if (context.issue.supportCode) {
            lines.push(`Support Code: ${context.issue.supportCode}`);
        }
    }

    lines.push('');
    lines.push('--- Context ---');

    // Environment
    if (context.endpoint) {
        lines.push(`Endpoint: ${context.endpoint}`);
    }

    if (context.workspaceId) {
        lines.push(`Workspace: ${context.workspaceId}`);
    }

    // Permissions
    if (context.scopes && context.scopes.length > 0) {
        lines.push(`Scopes: ${context.scopes.join(', ')}`);
    }

    // Resource context
    if (context.releaseId) {
        lines.push(`Release ID: ${context.releaseId}`);
    }
    if (context.serviceId) {
        lines.push(`Service ID: ${context.serviceId}`);
    }
    if (context.currentPage) {
        lines.push(`Page: ${context.currentPage}`);
    }

    lines.push('');
    lines.push(`Timestamp: ${timestamp}`);
    lines.push('');
    lines.push('--- End Request ---');

    return lines.join('\n');
}

/**
 * Build a human-friendly support request (for end users)
 */
export function buildHumanSupportRequest(context: SupportRequestContext): string {
    const timestamp = new Date().toISOString();
    const lines: string[] = [];

    lines.push('Hi,');
    lines.push('');
    lines.push('I encountered an issue in ProxGuard and need assistance.');
    lines.push('');

    // Issue description
    if (context.issue) {
        if (context.issue.kind === 'insufficient_scope') {
            lines.push('I tried to perform an action, but my access token doesn\'t have the required permissions.');
        } else if (context.issue.kind === 'network') {
            lines.push('I\'m having trouble connecting to the ProxGuard server.');
        } else if (context.issue.kind === 'server') {
            lines.push('The ProxGuard server returned an error.');
        } else {
            lines.push(`Issue type: ${context.issue.kind}`);
        }

        if (context.issue.supportCode) {
            lines.push(`Reference: ${context.issue.supportCode}`);
        }
    }

    lines.push('');
    lines.push('Details:');

    if (context.endpoint) {
        lines.push(`- Endpoint: ${context.endpoint}`);
    }
    if (context.workspaceId) {
        lines.push(`- Workspace: ${context.workspaceId}`);
    }
    if (context.scopes && context.scopes.length > 0) {
        lines.push(`- Current permissions: ${context.scopes.join(', ')}`);
    }
    if (context.releaseId) {
        lines.push(`- Release: ${context.releaseId}`);
    }
    if (context.serviceId) {
        lines.push(`- Service: ${context.serviceId}`);
    }

    lines.push('');
    lines.push(`Time: ${timestamp}`);

    return lines.join('\n');
}
