import React from 'react';
import { clsx } from 'clsx';

export type StatusVariant = 'success' | 'warning' | 'error' | 'neutral' | 'info';

interface BadgeProps {
    variant?: StatusVariant;
    children: React.ReactNode;
    className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ variant = 'neutral', children, className }) => {
    const styles = {
        success: 'bg-green-100 text-green-800',
        warning: 'bg-yellow-100 text-yellow-800',
        error: 'bg-red-100 text-red-800',
        neutral: 'bg-slate-100 text-slate-800',
        info: 'bg-blue-100 text-blue-800',
    };

    const dotStyles = {
        success: 'bg-green-500',
        warning: 'bg-yellow-500',
        error: 'bg-red-500',
        neutral: 'bg-slate-500',
        info: 'bg-blue-500',
    };

    return (
        <span className={clsx(
            'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
            styles[variant],
            className
        )}>
            <span className={clsx('w-1.5 h-1.5 rounded-full mr-1.5', dotStyles[variant])}></span>
            {children}
        </span>
    );
};
