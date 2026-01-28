'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface NavItem {
    label: string;
    href: string;
    external?: boolean;
}

const siteNav: NavItem[] = [
    { label: 'How it Works', href: '/#how-it-works' },
    { label: 'Pricing', href: '/pricing' },
    { label: 'Docs', href: '/docs' },
    { label: 'Security', href: '/security' },
];

const appNav: NavItem[] = [
    { label: 'Dashboard', href: '/app', external: true },
    { label: 'Services', href: '/app/services', external: true },
    { label: 'Releases', href: '/app/releases', external: true },
];

interface UnifiedNavProps {
    variant?: 'site' | 'app';
    showAppLinks?: boolean;
}

/**
 * Unified Navigation Component
 * 
 * Can be used in both the marketing site and the app.
 * - variant='site': Shows marketing site navigation
 * - variant='app': Shows app navigation
 * - showAppLinks: Shows "Go to App" link on site, "Back to Site" on app
 */
export default function UnifiedNav({ variant = 'site', showAppLinks = true }: UnifiedNavProps) {
    const pathname = usePathname();
    const navItems = variant === 'site' ? siteNav : appNav;

    const appBaseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://app.proxguard.io';
    const siteBaseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://proxguard.io';

    return (
        <nav className="fixed top-0 left-0 right-0 bg-white/95 backdrop-blur-sm border-b border-slate-200 z-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    {/* Logo */}
                    <Link
                        href={variant === 'site' ? '/' : '/app'}
                        className="flex items-center gap-2 font-bold text-xl text-slate-900"
                    >
                        <span className="text-2xl">🛡️</span>
                        <span>ProxGuard</span>
                    </Link>

                    {/* Main Nav */}
                    <div className="hidden md:flex items-center gap-6">
                        {navItems.map((item) => {
                            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                            const fullHref = item.external
                                ? `${variant === 'site' ? appBaseUrl : siteBaseUrl}${item.href}`
                                : item.href;

                            return (
                                <Link
                                    key={item.href}
                                    href={fullHref}
                                    className={`text-sm font-medium transition-colors ${isActive
                                            ? 'text-primary-600'
                                            : 'text-slate-600 hover:text-primary-600'
                                        }`}
                                >
                                    {item.label}
                                </Link>
                            );
                        })}
                    </div>

                    {/* CTA / Cross-links */}
                    <div className="flex items-center gap-3">
                        {showAppLinks && variant === 'site' && (
                            <Link
                                href={appBaseUrl}
                                className="text-sm text-slate-600 hover:text-primary-600 font-medium hidden sm:block"
                            >
                                Go to App →
                            </Link>
                        )}
                        {showAppLinks && variant === 'app' && (
                            <Link
                                href={siteBaseUrl}
                                className="text-sm text-slate-600 hover:text-primary-600 font-medium hidden sm:block"
                            >
                                ← Back to Site
                            </Link>
                        )}
                        <Link
                            href={variant === 'site' ? '/#get-started' : '/app/deploy'}
                            className="bg-primary-600 text-white px-4 py-2 rounded-lg font-semibold text-sm hover:bg-primary-700 transition-colors"
                        >
                            {variant === 'site' ? 'Get Started' : 'Deploy'}
                        </Link>
                    </div>
                </div>
            </div>
        </nav>
    );
}

/**
 * Export navigation items for use in other components
 */
export { siteNav, appNav };
export type { NavItem };
