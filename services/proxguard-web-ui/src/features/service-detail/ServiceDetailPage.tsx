import React, { useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useRelease } from '../../lib/api/hooks/useReleases';
import { Card } from '../../components/base/Card';
import { Badge } from '../../components/base/Badge';
import { Button } from '../../components/base/Button';
import { Tooltip } from '../../components/base/Tooltip';
import { ConfirmModal } from '../../components/base/ConfirmModal';
import { useToast } from '../../components/base/Toast';
import { Timeline } from './Timeline';
import { ArrowLeft, ExternalLink, Settings, RefreshCw, Trash2, Activity, FolderOpen, Plus, ChevronDown, Server } from 'lucide-react';
import { useProfileStore } from '../../lib/profiles/profileStore';
import {
    loadProjects,
    createProject,
    getServiceProject,
    assignServiceToProject,
    Project
} from '../../lib/projects/storage';

/**
 * T-431: UX Safety & Truthful Controls
 * All controls are disabled with honest explanations.
 * No backend side-effects are triggered.
 */

export const ServiceDetailPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const { data: release, isLoading } = useRelease(id);
    const { t } = useTranslation();
    const { showToast } = useToast();

    // T-431: Delete confirmation modal state
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

    // T-437: Project assignment state
    const [showProjectMenu, setShowProjectMenu] = useState(false);
    const [showNewProject, setShowNewProject] = useState(false);
    const [newProjectName, setNewProjectName] = useState('');
    const [projectsVersion, setProjectsVersion] = useState(0); // For refresh

    const projects = useMemo(() => loadProjects(), [projectsVersion]);
    const currentProjectId = useMemo(
        () => id ? getServiceProject(id) : null,
        [id, projectsVersion]
    );
    const currentProject = projects.find((p: Project) => p.id === currentProjectId);

    if (isLoading) return <div className="p-6">{t('common.loading')}</div>;
    if (!release) return <div className="p-6">Not found</div>;

    const isActive = release.status === 'deployed';
    const activeProfile = useProfileStore.getState().getActiveProfile();
    const isManaged = activeProfile?.managed === true;

    // T-431: Handle disabled control clicks
    const handleDisabledControlClick = () => {
        showToast(t('controls.unavailable_toast'), 'info');
    };

    // T-431: Handle delete confirmation
    const handleDeleteConfirm = () => {
        setIsDeleteModalOpen(false);
        showToast(t('danger.delete_unavailable_toast'), 'info');
        // NO backend call - this is intentional per T-431
    };

    // T-437: Handle project assignment
    const handleAssignProject = (projectId: string | null) => {
        if (id) {
            assignServiceToProject(id, projectId);
            setProjectsVersion(v => v + 1);
            const projectName = projectId
                ? projects.find((p: Project) => p.id === projectId)?.name
                : t('projects.none');
            showToast(t('projects.assigned', { project: projectName }), 'success');
        }
        setShowProjectMenu(false);
    };

    // T-437: Handle create new project
    const handleCreateProject = () => {
        if (newProjectName.trim() && id) {
            const newProject = createProject(newProjectName.trim());
            assignServiceToProject(id, newProject.id);
            setProjectsVersion(v => v + 1);
            setNewProjectName('');
            setShowNewProject(false);
            setShowProjectMenu(false);
            showToast(t('projects.created'), 'success');
        }
    };

    return (
        <div className="p-6 max-w-5xl mx-auto">
            {/* Header */}
            <div className="mb-6">
                <Link to="/dashboard" className="text-slate-500 hover:text-slate-700 text-sm flex items-center mb-4">
                    <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
                </Link>

                {/* T-441: Managed by Agent Banner */}
                {isManaged && (
                    <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg flex items-center gap-3">
                        <Server className="w-5 h-5 text-blue-600 flex-shrink-0" />
                        <div>
                            <p className="text-sm font-medium text-blue-800">
                                {t('managed.service.banner_title')}
                            </p>
                            <p className="text-xs text-blue-600">
                                {t('managed.service.banner_body')}
                            </p>
                        </div>
                    </div>
                )}
                <div className="flex justify-between items-start">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900 mb-2 flex items-center gap-3">
                            Service {release.release_id.substring(0, 8)}
                            {isActive && <Badge variant="success">Live</Badge>}
                        </h1>
                        <p className="text-slate-500 font-mono text-sm">{release.package_ref}</p>
                    </div>
                    {isActive && (
                        <Button variant="outline">
                            Open Website <ExternalLink className="w-4 h-4 ml-2" />
                        </Button>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Content */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Metrics */}
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        <Card padding={true}>
                            <div className="flex items-center gap-2 mb-1 text-slate-500 text-sm">
                                <Activity className="w-4 h-4" /> Uptime
                            </div>
                            <div className="text-2xl font-bold text-green-600">100%</div>
                        </Card>
                        <Card padding={true}>
                            <div className="text-slate-500 text-sm mb-1">CPU</div>
                            <div className="text-2xl font-bold text-blue-600">Low</div>
                        </Card>
                        <Card padding={true}>
                            <div className="text-slate-500 text-sm mb-1">Memory</div>
                            <div className="text-2xl font-bold text-slate-700">128MB</div>
                        </Card>
                    </div>

                    {/* Controls - T-431: Disabled with tooltips */}
                    <Card>
                        <h3 className="text-lg font-semibold mb-4">Controls</h3>
                        <div className="flex flex-wrap gap-3">
                            <Tooltip content={t('controls.restart.unavailable_tooltip')} disabled={true}>
                                <Button variant="secondary" disabled onClick={handleDisabledControlClick}>
                                    <RefreshCw className="w-4 h-4 mr-2" /> {t('controls.restart.label')}
                                </Button>
                            </Tooltip>
                            <Tooltip content={t('controls.settings.unavailable_tooltip')} disabled={true}>
                                <Button variant="secondary" disabled onClick={handleDisabledControlClick}>
                                    <Settings className="w-4 h-4 mr-2" /> {t('controls.settings.label')}
                                </Button>
                            </Tooltip>
                        </div>
                    </Card>

                    {/* Danger Zone - T-431: Requires confirmation modal */}
                    <div className="border border-red-200 rounded-lg p-6 bg-red-50/30">
                        <h3 className="text-lg font-semibold text-red-700 mb-2">
                            {t('danger.title')}
                        </h3>
                        <p className="text-sm text-red-600/70 mb-4">
                            {t('danger.text')}
                        </p>
                        <Button variant="danger" onClick={() => setIsDeleteModalOpen(true)}>
                            <Trash2 className="w-4 h-4 mr-2" /> {t('danger.delete_button')}
                        </Button>
                    </div>
                </div>

                {/* Sidebar */}
                <div className="lg:col-span-1 space-y-6">
                    {/* T-437: Project Assignment */}
                    <Card>
                        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                            <FolderOpen className="w-5 h-5 text-slate-600" />
                            {t('projects.assign_label')}
                        </h3>
                        <div className="relative">
                            <button
                                onClick={() => setShowProjectMenu(!showProjectMenu)}
                                className="w-full flex items-center justify-between px-3 py-2 text-sm border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                            >
                                <span className="text-slate-700">
                                    {currentProject?.name || t('projects.none')}
                                </span>
                                <ChevronDown className="w-4 h-4 text-slate-400" />
                            </button>

                            {showProjectMenu && (
                                <>
                                    <div
                                        className="fixed inset-0 z-10"
                                        onClick={() => {
                                            setShowProjectMenu(false);
                                            setShowNewProject(false);
                                        }}
                                    />
                                    <div className="absolute left-0 top-full mt-1 z-20 bg-white border border-slate-200 rounded-lg shadow-lg py-1 w-full">
                                        {/* No project */}
                                        <button
                                            onClick={() => handleAssignProject(null)}
                                            className={`w-full text-left px-4 py-2 text-sm hover:bg-slate-50 ${!currentProjectId ? 'text-primary font-medium' : 'text-slate-700'
                                                }`}
                                        >
                                            {t('projects.none')}
                                        </button>

                                        {/* Existing projects */}
                                        {projects.map((project: Project) => (
                                            <button
                                                key={project.id}
                                                onClick={() => handleAssignProject(project.id)}
                                                className={`w-full text-left px-4 py-2 text-sm hover:bg-slate-50 ${currentProjectId === project.id ? 'text-primary font-medium' : 'text-slate-700'
                                                    }`}
                                            >
                                                {project.name}
                                            </button>
                                        ))}

                                        {/* Create new */}
                                        <div className="border-t border-slate-100 mt-1 pt-1">
                                            {showNewProject ? (
                                                <div className="px-3 py-2">
                                                    <input
                                                        type="text"
                                                        value={newProjectName}
                                                        onChange={(e) => setNewProjectName(e.target.value)}
                                                        placeholder={t('projects.new_project_placeholder')}
                                                        className="w-full px-2 py-1 text-sm border border-slate-200 rounded focus:ring-2 focus:ring-primary/20 focus:border-primary"
                                                        onKeyDown={(e) => {
                                                            if (e.key === 'Enter') handleCreateProject();
                                                            if (e.key === 'Escape') setShowNewProject(false);
                                                        }}
                                                        autoFocus
                                                    />
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => setShowNewProject(true)}
                                                    className="w-full text-left px-4 py-2 text-sm text-primary hover:bg-slate-50 flex items-center gap-2"
                                                >
                                                    <Plus className="w-4 h-4" />
                                                    {t('projects.create')}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </Card>

                    {/* Timeline */}
                    <Card className="h-full">
                        <h3 className="text-lg font-semibold mb-4">Activity</h3>
                        <Timeline releaseId={release.release_id} />
                    </Card>
                </div>
            </div>

            {/* T-431: Delete Confirmation Modal */}
            <ConfirmModal
                isOpen={isDeleteModalOpen}
                title={t('danger.modal.title')}
                body={t('danger.modal.body')}
                cancelLabel={t('danger.modal.cancel')}
                confirmLabel={t('danger.modal.confirm')}
                onCancel={() => setIsDeleteModalOpen(false)}
                onConfirm={handleDeleteConfirm}
                danger={true}
            />
        </div>
    );
};

