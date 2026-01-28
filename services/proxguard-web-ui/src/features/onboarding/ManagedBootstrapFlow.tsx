/**
 * T-441: Managed Bootstrap Flow
 * 
 * 3-step wizard to connect a VPS via ProxGuard Agent:
 * 1. Copy bootstrap command
 * 2. Confirm execution
 * 3. Check connection
 */
import React, { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Copy, Check, Loader2, AlertCircle, Server, Terminal, CheckCircle2 } from 'lucide-react';
import { Button } from '../../components/base/Button';
import { Card } from '../../components/base/Card';
import { useToast } from '../../components/base/Toast';
import { useProfileStore } from '../../lib/profiles/profileStore';
import { SupportCopyButton } from '../../components/support/SupportCopyButton';
import { mapApiErrorToUx } from '../../lib/errors/mapApiErrorToUx';
import { UxIssue } from '../../lib/errors/taxonomy';

interface ManagedBootstrapFlowProps {
    onComplete?: () => void;
    onCancel?: () => void;
}

type Step = 'copy' | 'confirm' | 'check';

export const ManagedBootstrapFlow: React.FC<ManagedBootstrapFlowProps> = ({
    onComplete,
    onCancel,
}) => {
    const { t } = useTranslation();
    const { showToast } = useToast();
    const navigate = useNavigate();
    const { upsert, setActive } = useProfileStore();

    const [step, setStep] = useState<Step>('copy');
    const [copied, setCopied] = useState(false);
    const [checking, setChecking] = useState(false);
    const [error, setError] = useState<UxIssue | null>(null);
    const [endpoint, setEndpoint] = useState('http://localhost:8082');

    // Generate bootstrap command
    const bootstrapCommand = `curl -sSL https://install.proxguard.io | bash -s -- --endpoint ${endpoint}`;

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(bootstrapCommand);
            setCopied(true);
            showToast(t('managed.onboarding.copied'), 'success');
            setTimeout(() => setCopied(false), 3000);
        } catch {
            // Fallback
            const textArea = document.createElement('textarea');
            textArea.value = bootstrapCommand;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            setCopied(true);
            showToast(t('managed.onboarding.copied'), 'success');
        }
    };

    const handleConfirm = () => {
        setStep('check');
        checkConnection();
    };

    const checkConnection = useCallback(async () => {
        setChecking(true);
        setError(null);

        const maxAttempts = 10;
        const pollInterval = 3000;

        for (let attempt = 0; attempt < maxAttempts; attempt++) {
            try {
                const response = await fetch(`${endpoint.replace(/\/$/, '')}/status`);
                if (response.ok) {
                    const data = await response.json();
                    if (data.runtime_up) {
                        // Success! Create managed profile
                        const profile = upsert({
                            name: 'Managed Server',
                            endpointBaseUrl: endpoint,
                            token: '', // Managed mode doesn't need a token for agent endpoints
                            managed: true,
                        });
                        setActive(profile.id);
                        showToast(t('managed.onboarding.success'), 'success');

                        if (onComplete) {
                            onComplete();
                        } else {
                            navigate('/workspace');
                        }
                        return;
                    }
                }
            } catch (err) {
                // Continue polling
            }

            // Wait before next attempt
            await new Promise(resolve => setTimeout(resolve, pollInterval));
        }

        // Timeout - show error
        const issue = mapApiErrorToUx(new Error('Connection timeout'));
        setError(issue);
        setChecking(false);
    }, [endpoint, upsert, setActive, showToast, t, onComplete, navigate]);

    const renderStep = () => {
        switch (step) {
            case 'copy':
                return (
                    <div className="space-y-6">
                        {/* Step indicator */}
                        <div className="flex items-center gap-2 text-sm text-slate-500">
                            <span className="w-6 h-6 bg-primary text-white rounded-full flex items-center justify-center text-xs font-semibold">1</span>
                            {t('managed.bootstrap.step1_title')}
                        </div>

                        {/* Command box */}
                        <div className="bg-slate-900 rounded-lg p-4">
                            <div className="flex items-start gap-3">
                                <Terminal className="w-5 h-5 text-slate-400 flex-shrink-0 mt-0.5" />
                                <code className="text-sm text-green-400 font-mono break-all flex-1">
                                    {bootstrapCommand}
                                </code>
                            </div>
                        </div>

                        <p className="text-sm text-slate-500">
                            {t('managed.bootstrap.step1_body')}
                        </p>

                        {/* Endpoint input */}
                        <div>
                            <label className="block text-xs font-medium text-slate-500 mb-1">
                                {t('managed.bootstrap.endpoint_label')}
                            </label>
                            <input
                                type="text"
                                value={endpoint}
                                onChange={(e) => setEndpoint(e.target.value)}
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/50"
                                placeholder="http://localhost:8082"
                            />
                        </div>

                        <div className="flex gap-3">
                            <Button onClick={handleCopy} className="flex-1">
                                {copied ? (
                                    <>
                                        <Check className="w-4 h-4 mr-2" />
                                        {t('managed.onboarding.copied')}
                                    </>
                                ) : (
                                    <>
                                        <Copy className="w-4 h-4 mr-2" />
                                        {t('managed.onboarding.copy_command')}
                                    </>
                                )}
                            </Button>
                            <Button variant="secondary" onClick={() => setStep('confirm')}>
                                {t('managed.bootstrap.next')}
                            </Button>
                        </div>
                    </div>
                );

            case 'confirm':
                return (
                    <div className="space-y-6">
                        {/* Step indicator */}
                        <div className="flex items-center gap-2 text-sm text-slate-500">
                            <span className="w-6 h-6 bg-primary text-white rounded-full flex items-center justify-center text-xs font-semibold">2</span>
                            {t('managed.bootstrap.step2_title')}
                        </div>

                        <div className="bg-slate-50 rounded-lg p-6 text-center">
                            <Server className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                            <p className="text-sm text-slate-600 mb-2">
                                {t('managed.bootstrap.step2_body')}
                            </p>
                            <p className="text-xs text-slate-400">
                                {t('managed.bootstrap.step2_hint')}
                            </p>
                        </div>

                        <div className="flex gap-3">
                            <Button variant="secondary" onClick={() => setStep('copy')}>
                                {t('actions.back')}
                            </Button>
                            <Button onClick={handleConfirm} className="flex-1">
                                {t('managed.bootstrap.confirm_ran')}
                            </Button>
                        </div>
                    </div>
                );

            case 'check':
                return (
                    <div className="space-y-6">
                        {/* Step indicator */}
                        <div className="flex items-center gap-2 text-sm text-slate-500">
                            <span className="w-6 h-6 bg-primary text-white rounded-full flex items-center justify-center text-xs font-semibold">3</span>
                            {t('managed.bootstrap.step3_title')}
                        </div>

                        {checking && !error && (
                            <div className="bg-slate-50 rounded-lg p-8 text-center">
                                <Loader2 className="w-10 h-10 text-primary mx-auto mb-4 animate-spin" />
                                <p className="text-sm text-slate-600">
                                    {t('managed.bootstrap.checking')}
                                </p>
                                <p className="text-xs text-slate-400 mt-2">
                                    {t('managed.bootstrap.checking_hint')}
                                </p>
                            </div>
                        )}

                        {error && (
                            <div className="space-y-4">
                                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                                    <div className="flex items-start gap-3">
                                        <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                                        <div>
                                            <h4 className="font-medium text-amber-800">
                                                {t('managed.bootstrap.error_title')}
                                            </h4>
                                            <p className="text-sm text-amber-700 mt-1">
                                                {t('managed.bootstrap.error_body')}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-3">
                                    <Button variant="outline" onClick={() => checkConnection()}>
                                        {t('actions.retry')}
                                    </Button>
                                    <SupportCopyButton issue={error} variant="ghost" size="sm" />
                                </div>
                            </div>
                        )}

                        {!checking && !error && (
                            <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
                                <CheckCircle2 className="w-10 h-10 text-green-600 mx-auto mb-3" />
                                <p className="text-sm text-green-800 font-medium">
                                    {t('managed.bootstrap.success_title')}
                                </p>
                            </div>
                        )}
                    </div>
                );
        }
    };

    return (
        <Card className="p-6 max-w-lg mx-auto">
            <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-primary/20 to-primary/10 rounded-lg flex items-center justify-center">
                    <Server className="w-5 h-5 text-primary" />
                </div>
                <div>
                    <h2 className="text-lg font-semibold text-slate-800">
                        {t('managed.onboarding.title')}
                    </h2>
                    <p className="text-sm text-slate-500">
                        {t('managed.onboarding.subtitle')}
                    </p>
                </div>
            </div>

            {renderStep()}

            {onCancel && (
                <button
                    onClick={onCancel}
                    className="mt-6 text-sm text-slate-400 hover:text-slate-600 w-full text-center"
                >
                    {t('danger.modal.cancel')}
                </button>
            )}
        </Card>
    );
};
