/**
 * T-437: Environment Heuristics
 * Detect environment type from endpoint URL.
 */

export type EnvironmentType = 'local' | 'staging' | 'production';

/**
 * Detect environment type from endpoint URL using heuristics.
 * Rules:
 * 1. localhost, 127.0.0.1, or port-based local → 'local'
 * 2. Contains 'staging', 'stage', 'dev', 'test', 'sandbox' → 'staging'
 * 3. Everything else (including production, prod, api.) → 'production'
 */
export const detectEnvironment = (endpointUrl: string): EnvironmentType => {
    try {
        const url = new URL(endpointUrl);
        const hostname = url.hostname.toLowerCase();

        // Local development indicators
        if (
            hostname === 'localhost' ||
            hostname === '127.0.0.1' ||
            hostname.startsWith('192.168.') ||
            hostname.startsWith('10.') ||
            hostname.endsWith('.local') ||
            hostname.endsWith('.localhost')
        ) {
            return 'local';
        }

        // Staging/development indicators
        const stagingIndicators = [
            'staging',
            'stage',
            'dev',
            'development',
            'test',
            'sandbox',
            'preview',
            'demo',
            'beta',
            'qa',
        ];

        for (const indicator of stagingIndicators) {
            if (hostname.includes(indicator)) {
                return 'staging';
            }
        }

        // Default to production for anything else
        return 'production';
    } catch {
        // If URL parsing fails, assume production (safer)
        return 'production';
    }
};

/**
 * Get badge variant for environment type
 */
export const getEnvironmentBadgeVariant = (env: EnvironmentType): 'success' | 'warning' | 'error' => {
    switch (env) {
        case 'local':
            return 'success';
        case 'staging':
            return 'warning';
        case 'production':
            return 'error';
    }
};

/**
 * Check if environment is production (for warnings)
 */
export const isProduction = (endpointUrl: string): boolean => {
    return detectEnvironment(endpointUrl) === 'production';
};
