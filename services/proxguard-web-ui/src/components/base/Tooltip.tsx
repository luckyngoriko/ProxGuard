import React, { useState } from 'react';

/**
 * T-431: Tooltip Component
 * Shows explanatory text on hover for disabled controls.
 */

interface TooltipProps {
    content: string;
    children: React.ReactNode;
    disabled?: boolean; // Only show tooltip when disabled
}

export const Tooltip: React.FC<TooltipProps> = ({ content, children, disabled = false }) => {
    const [isVisible, setIsVisible] = useState(false);

    // Only show tooltip when the trigger element is disabled
    if (!disabled) {
        return <>{children}</>;
    }

    return (
        <div
            className="relative inline-block"
            onMouseEnter={() => setIsVisible(true)}
            onMouseLeave={() => setIsVisible(false)}
        >
            {children}
            {isVisible && (
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50">
                    <div className="bg-slate-800 text-white text-xs px-3 py-2 rounded-lg shadow-lg whitespace-nowrap">
                        {content}
                        <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800" />
                    </div>
                </div>
            )}
        </div>
    );
};
