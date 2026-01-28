import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import { Sparkles } from 'lucide-react';

/**
 * T-432: EmptyStateCard
 * Reusable component for calm, guided empty states.
 * No error styling - these are normal, expected states.
 */

interface EmptyStateCardProps {
    icon?: React.ReactNode;
    titleKey: string;
    bodyKey: string;
    ctaKey?: string;
    hintKey?: string;
    onCtaClick?: () => void;
}

export const EmptyStateCard: React.FC<EmptyStateCardProps> = ({
    icon,
    titleKey,
    bodyKey,
    ctaKey,
    hintKey,
    onCtaClick,
}) => {
    const { t } = useTranslation();

    return (
        <div className="text-center py-12 px-8 bg-gradient-to-b from-white to-slate-50 rounded-xl border border-slate-200 shadow-sm">
            {/* Icon */}
            <div className="mx-auto w-16 h-16 bg-gradient-to-br from-primary/10 to-primary/5 rounded-2xl flex items-center justify-center mb-6 shadow-inner">
                {icon || <Sparkles className="w-8 h-8 text-primary" />}
            </div>

            {/* Title */}
            <h2 className="text-xl font-semibold text-slate-800 mb-2">
                {t(titleKey)}
            </h2>

            {/* Body - calm, reassuring */}
            <p className="text-slate-500 mb-6 max-w-md mx-auto leading-relaxed">
                {t(bodyKey)}
            </p>

            {/* Primary CTA */}
            {ctaKey && onCtaClick && (
                <Button size="lg" onClick={onCtaClick} className="shadow-md">
                    {t(ctaKey)}
                </Button>
            )}

            {/* Secondary hint */}
            {hintKey && (
                <p className="text-xs text-slate-400 mt-4">
                    {t(hintKey)}
                </p>
            )}
        </div>
    );
};
