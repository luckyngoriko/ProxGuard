import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../components/base/Card';
import { Badge, StatusVariant } from '../../components/base/Badge';
import { Button } from '../../components/base/Button';
import { EmptyStateCard } from '../../components/base/EmptyStateCard';
import { PermissionEmptyState } from '../../components/authz/PermissionEmptyState';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useServices } from '../../lib/api/hooks/useServices';
import { Plus, Server, Globe, FolderOpen, ChevronDown } from 'lucide-react';
import { components } from '../../lib/api/generated/schema';
import { useProfileStore } from '../../lib/profiles/profileStore';
import { loadProjects, loadAssignments, Project } from '../../lib/projects/storage';
import { useCapabilities, isInsufficientScopeError } from '../../lib/authz/useCapabilities';
import { useWhoami, getWhoamiData } from '../../lib/whoami/useWhoami';

type ServiceResponse = components['schemas']['ServiceResponse'];

const ServiceCard: React.FC<{ service: ServiceResponse }> = ({ service }) => {
    const { t } = useTranslation();

    // Map Backend Status to UI Status
    const mapStatus = (status: string): { label: string, variant: StatusVariant } => {
        switch (status) {
            case 'deployed': return { label: t('common.status.healthy'), variant: 'success' };
            case 'submitted': return { label: 'Provisioning', variant: 'warning' };
            case 'pending': return { label: t('common.status.building'), variant: 'info' };
            case 'failed': return { label: t('common.status.failed'), variant: 'error' };
            default: return { label: status, variant: 'neutral' };
        }
    };

    const { label, variant } = mapStatus(service.status);

    return (
        <Card className="flex items-center justify-between hover:shadow-md transition-shadow">
            <div className="flex flex-col">
                <h3 className="text-lg font-semibold text-slate-800">
                    Service {service.title || service.release_id.substring(0, 8)}
                </h3>
                <div className="flex items-center gap-2 text-sm text-slate-500 font-mono">
                    <span>{service.package_ref}</span>
                    <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                    <span className="font-sans text-xs">
                        {service.created_at ? new Date(service.created_at).toLocaleString() : ''}
                    </span>
                </div>
            </div>

            <div className="flex items-center gap-4">
                <Badge variant={variant}>{label}</Badge>
                <Link to={`/services/${service.release_id}`}>
                    <Button variant="outline" size="sm">Manage</Button>
                </Link>
            </div>
        </Card>
    );
};

export const DashboardPage: React.FC = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { capabilities, isEnabled, isKnown } = useCapabilities();
    const whoami = useWhoami();
    const whoamiData = getWhoamiData(whoami);
    const { data: services, isLoading, isError, error } = useServices();
    const activeProfile = useProfileStore((state) => state.getActiveProfile());

    // Project filter state
    const [selectedProject, setSelectedProject] = useState<string | null>(null);
    const [showProjectMenu, setShowProjectMenu] = useState(false);

    // Load projects and assignments
    const projects = useMemo(() => loadProjects(), []);
    const assignments = useMemo(() => loadAssignments(), []);

    // Filter services by project
    const filteredServices = useMemo(() => {
        if (!services) return [];
        if (!selectedProject) return services;

        const projectServiceIds = assignments
            .filter(a => a.projectId === selectedProject)
            .map(a => a.serviceId);

        return services.filter(s => projectServiceIds.includes(s.release_id));
    }, [services, selectedProject, assignments]);

    const selectedProjectName = selectedProject
        ? projects.find((p: Project) => p.id === selectedProject)?.name
        : null;

    // T-438: Check for permission error (403 insufficient_scope)
    const isPermissionError = isInsufficientScopeError(error);
    const showPermissionState = (isEnabled && isKnown && !capabilities.canReadServices) || isPermissionError;

    return (
        <div className="p-6 max-w-5xl mx-auto">
            {/* Header with Workspace label */}
            <div className="flex justify-between items-start mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">{t('dashboard.title')}</h1>
                    {activeProfile && (
                        <Link
                            to="/workspace"
                            className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 mt-1"
                        >
                            <Globe className="w-4 h-4" />
                            <span>{t('header_v2.workspace_label', { name: activeProfile.name })}</span>
                        </Link>
                    )}
                </div>
                <div className="flex items-center gap-3">
                    {/* Project Filter */}
                    {projects.length > 0 && (
                        <div className="relative">
                            <button
                                onClick={() => setShowProjectMenu(!showProjectMenu)}
                                className="flex items-center gap-2 px-3 py-2 text-sm border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                            >
                                <FolderOpen className="w-4 h-4 text-slate-500" />
                                <span className="text-slate-700">
                                    {selectedProjectName || t('projects.filter_all')}
                                </span>
                                <ChevronDown className="w-4 h-4 text-slate-400" />
                            </button>

                            {showProjectMenu && (
                                <>
                                    <div
                                        className="fixed inset-0 z-10"
                                        onClick={() => setShowProjectMenu(false)}
                                    />
                                    <div className="absolute right-0 top-full mt-1 z-20 bg-white border border-slate-200 rounded-lg shadow-lg py-1 min-w-[160px]">
                                        <button
                                            onClick={() => {
                                                setSelectedProject(null);
                                                setShowProjectMenu(false);
                                            }}
                                            className={`w-full text-left px-4 py-2 text-sm hover:bg-slate-50 ${!selectedProject ? 'text-primary font-medium' : 'text-slate-700'
                                                }`}
                                        >
                                            {t('projects.filter_all')}
                                        </button>
                                        {projects.map((project: Project) => (
                                            <button
                                                key={project.id}
                                                onClick={() => {
                                                    setSelectedProject(project.id);
                                                    setShowProjectMenu(false);
                                                }}
                                                className={`w-full text-left px-4 py-2 text-sm hover:bg-slate-50 ${selectedProject === project.id ? 'text-primary font-medium' : 'text-slate-700'
                                                    }`}
                                            >
                                                {project.name}
                                            </button>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>
                    )}

                    <Link to="new">
                        <Button>
                            <Plus className="w-4 h-4 mr-2" />
                            {t('dashboard.new_deployment')}
                        </Button>
                    </Link>
                </div>
            </div>

            {isLoading && (
                <div className="grid gap-4">
                    {[1, 2, 3].map(i => (
                        <Card key={i} className="animate-pulse h-24 bg-slate-50">Loading...</Card>
                    ))}
                </div>
            )}

            {/* T-438/T-439: Permission state - show calm message with request access */}
            {!isLoading && showPermissionState && (
                <PermissionEmptyState
                    action="read_services"
                    missingScopes={['read:services']}
                    workspaceId={whoamiData?.workspace_id}
                />
            )}

            {/* Regular error state (not permission) */}
            {isError && !isPermissionError && (
                <Card className="border-red-200 text-red-600">
                    Failed to load services. Please check the backend connection.
                </Card>
            )}

            {!isLoading && !isError && !showPermissionState && filteredServices.length === 0 ? (
                selectedProject ? (
                    <Card className="p-8 text-center text-slate-500">
                        <FolderOpen className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                        <p>{t('projects.none')}</p>
                    </Card>
                ) : (
                    <EmptyStateCard
                        icon={<Server className="w-8 h-8 text-primary" />}
                        titleKey="empty.dashboard.title"
                        bodyKey="empty.dashboard.body"
                        ctaKey="empty.dashboard.cta"
                        hintKey="empty.dashboard.hint"
                        onCtaClick={() => navigate('new')}
                    />
                )
            ) : !showPermissionState && (
                <div className="grid gap-4">
                    {filteredServices.map(service => (
                        <ServiceCard key={service.release_id} service={service} />
                    ))}
                </div>
            )}

            <Outlet />
        </div>
    );
};
