/**
 * T-439: Request Access Copy Generator
 * 
 * Generates a formatted text block for support/admin requests.
 * ❌ Never includes token or sensitive data
 */

import { PermissionAction, getActionDescription } from './permissionCopy';

export interface RequestAccessContext {
    action: PermissionAction;
    missingScopes: string[];
    workspaceId?: string | null;
    endpoint?: string;
}

/**
 * Generate a support request template for clipboard
 */
export function generateRequestAccessCopy(context: RequestAccessContext): string {
    const actionText = getActionDescription(context.action);
    const scopesList = context.missingScopes.join(', ');
    const timestamp = new Date().toISOString();

    const lines = [
        'Hi,',
        '',
        `I tried to ${actionText} in ProxGuard, but my access token doesn't allow this action.`,
        '',
        `Missing permissions: ${scopesList}`,
    ];

    if (context.workspaceId) {
        lines.push(`Workspace: ${context.workspaceId}`);
    }

    if (context.endpoint) {
        lines.push(`Endpoint: ${context.endpoint}`);
    }

    lines.push('');
    lines.push(`Time: ${timestamp}`);

    return lines.join('\n');
}
