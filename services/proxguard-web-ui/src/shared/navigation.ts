/**
 * Shared Navigation Configuration
 * 
 * This file is shared between the Next.js website and React web-ui.
 * Copy this to apps/website/src/lib/navigation.ts when updating.
 */

export interface NavItem {
    label: string;
    href: string;
    icon?: string;
    external?: boolean;
}

// Marketing site navigation
export const siteNav: NavItem[] = [
    { label: 'How it Works', href: '/#how-it-works' },
    { label: 'Pricing', href: '/pricing' },
    { label: 'Docs', href: '/docs' },
    { label: 'Security', href: '/security' },
    { label: 'Blog', href: '/blog' },
];

// App navigation
export const appNav: NavItem[] = [
    { label: 'Dashboard', href: '/dashboard', icon: '📊' },
    { label: 'Services', href: '/services', icon: '📦' },
    { label: 'Releases', href: '/releases', icon: '🚀' },
    { label: 'DNS', href: '/dns', icon: '🌐' },
    { label: 'Team', href: '/team', icon: '👥' },
    { label: 'Settings', href: '/settings', icon: '⚙️' },
];

// Get base URLs for cross-linking
export function getBaseUrls() {
    // In browser, use window location or environment
    if (typeof window !== 'undefined') {
        return {
            site: import.meta.env?.VITE_SITE_URL || 'https://proxguard.io',
            app: import.meta.env?.VITE_APP_URL || window.location.origin,
            api: import.meta.env?.VITE_API_URL || 'https://api.proxguard.io',
        };
    }
    // Server-side defaults
    return {
        site: 'https://proxguard.io',
        app: 'https://app.proxguard.io',
        api: 'https://api.proxguard.io',
    };
}

// Build cross-link URL
export function buildCrossLink(path: string, target: 'site' | 'app'): string {
    const urls = getBaseUrls();
    return `${urls[target]}${path}`;
}
