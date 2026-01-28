import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { templates, ManifestTemplateType, ManifestConfig, PortConfig } from '../manifests/templates';
import { Button } from '../../components/base/Button';
import { Tooltip } from '../../components/base/Tooltip';
import { useToast } from '../../components/base/Toast';
import { useCreateRun, useRunEvidence } from '../../lib/api/hooks/useRuns';
import { useCreateRelease, useSubmitRelease } from '../../lib/api/hooks/useReleases';
import { useServiceStore } from '../../stores/useServiceStore';
import { useCapabilities } from '../../lib/authz/useCapabilities';
import { Code, PenTool, Box, CheckCircle, AlertTriangle, Plus, Trash2 } from 'lucide-react';

const icons = {
    Code, PenTool, Box
};

type RuntimeType = 'docker' | 'kubernetes' | 'nomad';

export const WizardModal: React.FC = () => {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const { showToast } = useToast();
    const trackRelease = useServiceStore(state => state.trackRelease);
    const { capabilities, isEnabled, isKnown } = useCapabilities();

    const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
    const [selectedTemplate, setSelectedTemplate] = useState<ManifestTemplateType>('static');

    // T-441C: Enhanced config state
    const [config, setConfig] = useState<ManifestConfig>({
        name: '',
        project: 'default',
        runtime: 'docker',
        image: '',
        ports: [{ container: 80, host: 80, protocol: 'TCP', public: true }],
        env: {},
    });

    const [runId, setRunId] = useState<string | null>(null);
    const [releaseId, setReleaseId] = useState<string | null>(null);

    // T-438: Permission checks
    const canSimulate = !isEnabled || !isKnown || capabilities.canCreateRuns;
    const canDeploy = !isEnabled || !isKnown || capabilities.canCreateReleases;

    // Hooks
    const createRun = useCreateRun();
    const runEvidence = useRunEvidence(runId || undefined);
    const createRelease = useCreateRelease();
    const submitRelease = useSubmitRelease();

    // Port management
    const addPort = () => {
        const newPorts = [...(config.ports || []), { container: 8080, protocol: 'TCP' as const }];
        setConfig({ ...config, ports: newPorts });
    };

    const removePort = (index: number) => {
        const newPorts = (config.ports || []).filter((_, i) => i !== index);
        setConfig({ ...config, ports: newPorts });
    };

    const updatePort = (index: number, field: keyof PortConfig, value: number | boolean | string) => {
        const newPorts = [...(config.ports || [])];
        newPorts[index] = { ...newPorts[index], [field]: value };
        setConfig({ ...config, ports: newPorts });
    };

    // Env management
    const [newEnvKey, setNewEnvKey] = useState('');
    const [newEnvValue, setNewEnvValue] = useState('');

    const addEnv = () => {
        if (newEnvKey.trim()) {
            setConfig({ ...config, env: { ...config.env, [newEnvKey]: newEnvValue } });
            setNewEnvKey('');
            setNewEnvValue('');
        }
    };

    const removeEnv = (key: string) => {
        const newEnv = { ...config.env };
        delete newEnv[key];
        setConfig({ ...config, env: newEnv });
    };

    // Handlers
    const handleSimulate = async () => {
        const template = templates.find(t => t.id === selectedTemplate);
        if (!template) return;

        const manifest = template.defaultManifest(config);

        try {
            const res = await createRun.mutateAsync({
                change_ref: 'wizard-v1',
                manifest: manifest as unknown as Record<string, unknown>,
                smoke: true,
            });
            setRunId(res.run_id);
            setStep(3);
        } catch (e) {
            console.error(e);
            showToast('Failed to start simulation', 'error');
        }
    };

    const handleDeploy = async () => {
        if (!runId) return;
        try {
            const relRes = await createRelease.mutateAsync({ run_id: runId });
            setReleaseId(relRes.release_id);

            await submitRelease.mutateAsync(relRes.release_id);

            trackRelease(relRes.release_id);
            setStep(4);
        } catch (e) {
            console.error(e);
            showToast('Failed to deploy', 'error');
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto flex flex-col">
                {/* Header */}
                <div className="p-4 sm:p-6 border-b border-slate-100 flex justify-between items-center">
                    <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                        {step === 1 && t('wizard.step1_title')}
                        {step === 2 && t('wizard.step2_title')}
                        {step === 3 && t('wizard.step3_title')}
                        {step === 4 && t('wizard.step4_title')}
                    </h2>
                    {step < 4 && (
                        <button
                            onClick={() => navigate('/dashboard')}
                            className="text-slate-400 hover:text-slate-600 p-2"
                        >
                            ✕
                        </button>
                    )}
                </div>

                {/* Content */}
                <div className="p-4 sm:p-6 flex-1 overflow-y-auto">

                    {/* STEP 1: SELECT TEMPLATE */}
                    {step === 1 && (
                        <>
                            <div className="mb-6 p-4 bg-gradient-to-r from-primary/5 to-primary/10 rounded-lg border border-primary/20">
                                <h4 className="text-sm font-semibold text-primary mb-1">{t('wizard.helper.title')}</h4>
                                <p className="text-xs text-slate-600">{t('wizard.helper.body')}</p>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                                {templates.map(tmpl => {
                                    const Icon = icons[tmpl.icon as keyof typeof icons] || Box;
                                    const isSelected = selectedTemplate === tmpl.id;
                                    return (
                                        <div
                                            key={tmpl.id}
                                            onClick={() => setSelectedTemplate(tmpl.id)}
                                            className={`cursor-pointer p-4 border rounded-lg transition-all ${isSelected ? 'border-primary ring-2 ring-primary/10 bg-primary/5' : 'border-slate-200 hover:border-slate-300'}`}
                                        >
                                            <Icon className={`w-8 h-8 mb-3 ${isSelected ? 'text-primary' : 'text-slate-500'}`} />
                                            <h3 className="font-semibold text-slate-900">{tmpl.title}</h3>
                                            <p className="text-xs text-slate-500 mt-1">{tmpl.description}</p>
                                        </div>
                                    )
                                })}
                            </div>
                        </>
                    )}

                    {/* STEP 2: CONFIGURE */}
                    {step === 2 && (
                        <div className="space-y-6">
                            {/* Name & Project */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">
                                        {t('wizard.step2.name_label')}
                                    </label>
                                    <input
                                        type="text"
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-primary focus:border-primary"
                                        placeholder={t('wizard.step2.name_placeholder')}
                                        value={config.name}
                                        onChange={e => setConfig({ ...config, name: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">
                                        {t('wizard.step2.project_label')}
                                    </label>
                                    <input
                                        type="text"
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                                        placeholder={t('wizard.step2.project_placeholder')}
                                        value={config.project || ''}
                                        onChange={e => setConfig({ ...config, project: e.target.value })}
                                    />
                                </div>
                            </div>

                            {/* Runtime Selector */}
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-2">
                                    {t('wizard.step2.runtime_label')}
                                </label>
                                <div className="flex flex-wrap gap-2">
                                    {(['docker', 'kubernetes', 'nomad'] as RuntimeType[]).map(rt => (
                                        <button
                                            key={rt}
                                            onClick={() => setConfig({ ...config, runtime: rt })}
                                            className={`px-4 py-2 rounded-lg border transition-all text-sm ${config.runtime === rt
                                                ? 'border-primary bg-primary text-white'
                                                : 'border-slate-200 hover:border-slate-300 text-slate-700'
                                                }`}
                                        >
                                            {t(`wizard.step2.runtime_${rt}`)}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Docker Image (for container template) */}
                            {selectedTemplate === 'container' && (
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">
                                        {t('wizard.step2.image_label')}
                                    </label>
                                    <input
                                        type="text"
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                                        placeholder={t('wizard.step2.image_placeholder')}
                                        value={config.image || ''}
                                        onChange={e => setConfig({ ...config, image: e.target.value })}
                                    />
                                </div>
                            )}

                            {/* Ports */}
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-2">
                                    {t('wizard.step2.ports_label')}
                                </label>
                                <div className="space-y-2">
                                    {(config.ports || []).map((port, idx) => (
                                        <div key={idx} className="flex flex-wrap items-center gap-2 p-2 bg-slate-50 rounded-lg">
                                            <input
                                                type="number"
                                                className="w-20 px-2 py-1 border border-slate-300 rounded text-sm"
                                                placeholder={t('wizard.step2.container_port')}
                                                value={port.container}
                                                onChange={e => updatePort(idx, 'container', parseInt(e.target.value) || 0)}
                                            />
                                            <span className="text-slate-400">→</span>
                                            <input
                                                type="number"
                                                className="w-20 px-2 py-1 border border-slate-300 rounded text-sm"
                                                placeholder={t('wizard.step2.host_port')}
                                                value={port.host || ''}
                                                onChange={e => updatePort(idx, 'host', parseInt(e.target.value) || 0)}
                                            />
                                            <label className="flex items-center gap-1 text-sm text-slate-600">
                                                <input
                                                    type="checkbox"
                                                    checked={port.public || false}
                                                    onChange={e => updatePort(idx, 'public', e.target.checked)}
                                                    className="rounded"
                                                />
                                                {t('wizard.step2.public_toggle')}
                                            </label>
                                            <button
                                                onClick={() => removePort(idx)}
                                                className="p-1 text-red-500 hover:bg-red-50 rounded"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ))}
                                    <button
                                        onClick={addPort}
                                        className="flex items-center gap-1 text-sm text-primary hover:text-primary/80 px-2 py-1"
                                    >
                                        <Plus className="w-4 h-4" />
                                        {t('wizard.step2.ports_add')}
                                    </button>
                                </div>
                            </div>

                            {/* Environment Variables */}
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-2">
                                    {t('wizard.step2.env_label')}
                                </label>
                                <div className="space-y-2">
                                    {Object.entries(config.env || {}).map(([key, value]) => (
                                        <div key={key} className="flex items-center gap-2 p-2 bg-slate-50 rounded-lg">
                                            <span className="px-2 py-1 bg-slate-200 rounded text-sm font-mono">{key}</span>
                                            <span className="text-slate-400">=</span>
                                            <span className="flex-1 text-sm font-mono text-slate-600 truncate">{value}</span>
                                            <button
                                                onClick={() => removeEnv(key)}
                                                className="p-1 text-red-500 hover:bg-red-50 rounded"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ))}
                                    <div className="flex flex-wrap items-center gap-2">
                                        <input
                                            type="text"
                                            className="flex-1 min-w-[100px] px-2 py-1 border border-slate-300 rounded text-sm"
                                            placeholder={t('wizard.step2.env_key')}
                                            value={newEnvKey}
                                            onChange={e => setNewEnvKey(e.target.value)}
                                        />
                                        <input
                                            type="text"
                                            className="flex-1 min-w-[100px] px-2 py-1 border border-slate-300 rounded text-sm"
                                            placeholder={t('wizard.step2.env_value')}
                                            value={newEnvValue}
                                            onChange={e => setNewEnvValue(e.target.value)}
                                        />
                                        <button
                                            onClick={addEnv}
                                            disabled={!newEnvKey.trim()}
                                            className="flex items-center gap-1 text-sm text-primary hover:text-primary/80 px-2 py-1 disabled:opacity-50"
                                        >
                                            <Plus className="w-4 h-4" />
                                            {t('wizard.step2.env_add')}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* STEP 3: SIMULATE */}
                    {step === 3 && (
                        <div className="space-y-4">
                            <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                                <h4 className="font-medium text-slate-900 mb-2">Analyzing Intent...</h4>
                                {runEvidence.isLoading && <span className="text-slate-500 text-sm">Running policy checks...</span>}
                                {runEvidence.data && (
                                    <div className="space-y-2">
                                        <div className="flex items-center text-green-600 text-sm">
                                            <CheckCircle className="w-4 h-4 mr-2" />
                                            Policy Verdict: {runEvidence.data.verdict}
                                        </div>
                                        <div className="text-xs text-slate-500 font-mono">
                                            Inputs Hash: {runEvidence.data.inputs_hash?.substring(0, 8)}
                                        </div>
                                    </div>
                                )}
                            </div>
                            {runEvidence.isError && (
                                <div className="flex items-center text-red-600 bg-red-50 p-3 rounded-lg">
                                    <AlertTriangle className="w-5 h-5 mr-2" />
                                    Simulation Failed. Please check inputs.
                                </div>
                            )}
                        </div>
                    )}

                    {/* STEP 4: SUCCESS */}
                    {step === 4 && (
                        <div className="text-center py-8">
                            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <CheckCircle className="w-10 h-10 text-green-600" />
                            </div>
                            <h3 className="text-2xl font-bold text-slate-900 mb-2">{t('wizard.success.title')}</h3>
                            <p className="text-slate-600 mb-6">{t('wizard.success.body')}</p>
                            <p className="text-sm text-slate-400 font-mono mb-6">{t('wizard.success.release_label')}: {releaseId}</p>
                        </div>
                    )}

                </div>

                {/* Footer */}
                <div className="p-4 sm:p-6 border-t border-slate-100 flex flex-wrap justify-end gap-3 bg-slate-50 rounded-b-xl">
                    {step === 1 && (
                        <>
                            <Button variant="ghost" onClick={() => navigate('/dashboard')} className="w-full sm:w-auto">
                                {t('wizard.actions.cancel')}
                            </Button>
                            <Button onClick={() => setStep(2)} className="w-full sm:w-auto">
                                {t('wizard.actions.next')}
                            </Button>
                        </>
                    )}
                    {step === 2 && (
                        <>
                            <Button variant="ghost" onClick={() => setStep(1)} className="w-full sm:w-auto">
                                {t('wizard.actions.back')}
                            </Button>
                            {canSimulate ? (
                                <Button onClick={handleSimulate} disabled={createRun.isPending} className="w-full sm:w-auto">
                                    {createRun.isPending ? t('wizard.actions.simulating') : t('wizard.actions.simulate')}
                                </Button>
                            ) : (
                                <Tooltip content={t('permissions.not_permitted_tooltip')} disabled>
                                    <Button
                                        disabled
                                        onClick={() => showToast(t('permissions.not_permitted_toast'), 'warning')}
                                        className="cursor-not-allowed w-full sm:w-auto"
                                    >
                                        {t('wizard.actions.simulate')}
                                    </Button>
                                </Tooltip>
                            )}
                        </>
                    )}
                    {step === 3 && (
                        <>
                            <Button variant="ghost" onClick={() => setStep(2)} className="w-full sm:w-auto">
                                {t('wizard.actions.back')}
                            </Button>
                            {canDeploy ? (
                                <Button onClick={handleDeploy} disabled={!runEvidence.data || createRelease.isPending} className="w-full sm:w-auto">
                                    {createRelease.isPending ? t('wizard.actions.deploying') : t('wizard.actions.deploy')}
                                </Button>
                            ) : (
                                <Tooltip content={t('permissions.not_permitted_tooltip')} disabled>
                                    <Button
                                        disabled
                                        onClick={() => showToast(t('permissions.not_permitted_toast'), 'warning')}
                                        className="cursor-not-allowed w-full sm:w-auto"
                                    >
                                        {t('wizard.actions.deploy')}
                                    </Button>
                                </Tooltip>
                            )}
                        </>
                    )}
                    {step === 4 && (
                        <Button onClick={() => navigate(`/services/${releaseId}`)} className="w-full sm:w-auto">
                            {t('wizard.actions.view_status')}
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
};
