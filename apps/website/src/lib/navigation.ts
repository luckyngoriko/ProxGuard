/**
 * Navigation Configuration
 * 
 * Shared between website and app for unified navigation experience.
 * This file can be copied to/shared with proxguard-web-ui.
 */

export interface NavItem {
    label: string;
    href: string;
    icon?: string;
    children?: NavItem[];
}

export interface NavConfig {
    site: NavItem[];
    app: NavItem[];
    docs: NavItem[];
}

export const navConfig: NavConfig = {
    // Marketing site navigation
    site: [
        { label: 'How it Works', href: '/#how-it-works' },
        { label: 'Pricing', href: '/pricing' },
        { label: 'Docs', href: '/docs' },
        { label: 'Security', href: '/security' },
        { label: 'Blog', href: '/blog' },
    ],

    // App navigation
    app: [
        { label: 'Dashboard', href: '/dashboard', icon: '📊' },
        { label: 'Services', href: '/services', icon: '📦' },
        { label: 'Releases', href: '/releases', icon: '🚀' },
        { label: 'DNS', href: '/dns', icon: '🌐' },
        { label: 'Team', href: '/team', icon: '👥' },
        { label: 'Settings', href: '/settings', icon: '⚙️' },
    ],

    // Documentation sidebar
    docs: [
        {
            label: 'Getting Started',
            href: '/docs',
            children: [
                { label: 'Introduction', href: '/docs/intro' },
                { label: 'Quick Start', href: '/docs/quickstart' },
            ],
        },
        {
            label: 'Specifications',
            href: '/docs/spec',
            children: [
                { label: 'Service Manifest v1', href: '/docs/spec/service-manifest-v1' },
            ],
        },
        {
            label: 'Architecture',
            href: '/docs/architecture',
            children: [
                { label: 'Runtime Adapters', href: '/docs/architecture/runtime-adapters' },
            ],
        },
        {
            label: 'Billing',
            href: '/docs/billing',
            children: [
                { label: 'Pricing Model', href: '/docs/billing/model' },
            ],
        },
        {
            label: 'Security',
            href: '/docs/security',
            children: [
                { label: 'RBAC', href: '/docs/security/rbac' },
            ],
        },
        {
            label: 'Self-Hosted',
            href: '/docs/selfhost',
            children: [
                { label: 'TrueNAS Guide', href: '/docs/selfhost/truenas' },
            ],
        },
    ],
};

/**
 * Get base URLs for cross-linking
 */
export function getBaseUrls() {
    return {
        site: process.env.NEXT_PUBLIC_SITE_URL || 'https://proxguard.io',
        app: process.env.NEXT_PUBLIC_APP_URL || 'https://app.proxguard.io',
        api: process.env.NEXT_PUBLIC_API_URL || 'https://api.proxguard.io',
    };
}
