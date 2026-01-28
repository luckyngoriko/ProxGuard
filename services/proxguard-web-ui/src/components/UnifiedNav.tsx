import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { appNav, getBaseUrls } from '../shared/navigation';

interface UnifiedNavProps {
    showSiteLinks?: boolean;
}

/**
 * Unified Navigation for ProxGuard Web UI
 * 
 * Provides consistent navigation with cross-links to the marketing site.
 * For unified experience across site and app.
 */
export const UnifiedNav: React.FC<UnifiedNavProps> = ({ showSiteLinks = true }) => {
    const location = useLocation();
    const urls = getBaseUrls();

    return (
        <nav className="fixed top-0 left-0 right-0 bg-white/95 backdrop-blur-sm border-b border-slate-200 z-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    {/* Logo */}
                    <Link to="/dashboard" className="flex items-center gap-2 font-bold text-xl text-slate-900">
                        <span className="text-2xl">🛡️</span>
                        <span>ProxGuard</span>
                    </Link>

                    {/* App Navigation */}
                    <div className="hidden md:flex items-center gap-6">
                        {appNav.map((item) => {
                            const isActive = location.pathname === item.href ||
                                location.pathname.startsWith(item.href + '/');
                            return (
                                <Link
                                    key={item.href}
                                    to={item.href}
                                    className={`text-sm font-medium transition-colors flex items-center gap-1 ${isActive
                                        ? 'text-primary-600'
                                        : 'text-slate-600 hover:text-primary-600'
                                        }`}
                                >
                                    {item.icon && <span>{item.icon}</span>}
                                    {item.label}
                                </Link>
                            );
                        })}
                    </div>

                    {/* Cross-links */}
                    <div className="flex items-center gap-3">
                        {showSiteLinks && (
                            <a
                                href={urls.site}
                                className="text-sm text-slate-600 hover:text-primary-600 font-medium hidden sm:block"
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                ← Back to Site
                            </a>
                        )}
                        <Link
                            to="/services/new"
                            className="bg-primary-600 text-white px-4 py-2 rounded-lg font-semibold text-sm hover:bg-primary-700 transition-colors"
                        >
                            Deploy
                        </Link>
                    </div>
                </div>
            </div>
        </nav>
    );
};

export default UnifiedNav;
