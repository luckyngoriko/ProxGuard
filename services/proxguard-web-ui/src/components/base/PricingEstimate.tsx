import React from 'react';
import { useTranslation } from 'react-i18next';
import { DollarSign, Cpu, Database, Globe, Shield, Users } from 'lucide-react';

interface CostBreakdown {
    base_service?: number;
    replicas?: { count: number; cost: number };
    cpu?: { value: string; cost: number };
    memory?: { value: string; cost: number };
    dns_zone?: number;
    ingress_tls?: number;
    team_seats?: { count: number; cost: number };
}

interface PricingEstimateProps {
    estimatedCost: {
        monthly_estimate_usd: number;
        breakdown: CostBreakdown;
        billing_plan?: string;
    } | null;
    isLoading?: boolean;
}

export const PricingEstimate: React.FC<PricingEstimateProps> = ({ estimatedCost, isLoading }) => {
    const { t } = useTranslation();

    if (isLoading) {
        return (
            <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 animate-pulse">
                <div className="h-6 bg-slate-200 rounded w-1/3 mb-4"></div>
                <div className="h-4 bg-slate-200 rounded w-1/2"></div>
            </div>
        );
    }

    if (!estimatedCost) {
        return null;
    }

    const { monthly_estimate_usd, breakdown, billing_plan } = estimatedCost;

    const lineItems = [
        breakdown.base_service && {
            icon: DollarSign,
            label: t('billing.base_service'),
            cost: breakdown.base_service,
        },
        breakdown.replicas && {
            icon: Cpu,
            label: `${t('billing.replicas')} (×${breakdown.replicas.count})`,
            cost: breakdown.replicas.cost,
        },
        breakdown.cpu && {
            icon: Cpu,
            label: `${t('billing.cpu')} (${breakdown.cpu.value})`,
            cost: breakdown.cpu.cost,
        },
        breakdown.memory && {
            icon: Database,
            label: `${t('billing.memory')} (${breakdown.memory.value})`,
            cost: breakdown.memory.cost,
        },
        breakdown.dns_zone && {
            icon: Globe,
            label: t('billing.dns_zone'),
            cost: breakdown.dns_zone,
        },
        breakdown.ingress_tls && {
            icon: Shield,
            label: t('billing.ingress_tls'),
            cost: breakdown.ingress_tls,
        },
        breakdown.team_seats && {
            icon: Users,
            label: `${t('billing.team_seats')} (×${breakdown.team_seats.count})`,
            cost: breakdown.team_seats.cost,
        },
    ].filter(Boolean) as { icon: React.FC<any>; label: string; cost: number }[];

    return (
        <div className="bg-gradient-to-br from-slate-50 to-primary/5 p-4 sm:p-6 rounded-xl border border-slate-200">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
                <h4 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-primary" />
                    {t('billing.estimate_title')}
                </h4>
                {billing_plan && (
                    <span className="text-xs px-2 py-1 bg-primary/10 text-primary rounded-full">
                        {billing_plan}
                    </span>
                )}
            </div>

            {/* Line Items */}
            <div className="space-y-2 mb-4">
                {lineItems.map((item, idx) => {
                    const Icon = item.icon;
                    return (
                        <div key={idx} className="flex justify-between items-center text-sm">
                            <span className="flex items-center gap-2 text-slate-600">
                                <Icon className="w-3.5 h-3.5 text-slate-400" />
                                {item.label}
                            </span>
                            <span className="text-slate-700 font-mono">
                                ${item.cost.toFixed(2)}
                            </span>
                        </div>
                    );
                })}
            </div>

            {/* Total */}
            <div className="border-t border-slate-200 pt-3 flex justify-between items-center">
                <span className="text-sm font-semibold text-slate-700">
                    {t('billing.monthly_total')}
                </span>
                <span className="text-xl font-bold text-primary">
                    ${monthly_estimate_usd.toFixed(2)}
                    <span className="text-xs text-slate-500 font-normal ml-1">/mo</span>
                </span>
            </div>

            {/* No Hidden Fees */}
            <p className="text-xs text-slate-500 mt-3 text-center">
                {t('billing.no_hidden_fees')}
            </p>
        </div>
    );
};
