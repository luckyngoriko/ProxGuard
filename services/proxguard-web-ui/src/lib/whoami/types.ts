/**
 * T-438: Whoami data types
 */

export interface WhoamiResponse {
    workspace_id: string;
    workspace_name: string;
    actor_id: string;
    actor_type: string;
    scopes: string[];
    issued_at: string;
    token_fingerprint: string;
}

export interface WhoamiError {
    error: {
        code: string;
        message_key: string;
        hint?: string;
    };
}

export type WhoamiResult =
    | { status: 'success'; data: WhoamiResponse }
    | { status: 'unauthorized'; error: WhoamiError }
    | { status: 'forbidden'; error: WhoamiError }
    | { status: 'unavailable'; message: string }
    | { status: 'loading' }
    | { status: 'disabled' };
