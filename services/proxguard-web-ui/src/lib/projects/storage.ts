/**
 * T-437: Projects Storage
 * Client-side project grouping for services.
 */

export interface Project {
    id: string;
    name: string;
    createdAt: string;
}

export interface ServiceProjectAssignment {
    serviceId: string;
    projectId: string;
}

const PROJECTS_KEY = 'proxguard.projects.v1';
const ASSIGNMENTS_KEY = 'proxguard.projects.assignments.v1';

/**
 * Generate project ID
 */
export const generateProjectId = (): string => {
    return `proj_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
};

/**
 * Load all projects
 */
export const loadProjects = (): Project[] => {
    try {
        const data = localStorage.getItem(PROJECTS_KEY);
        if (!data) return [];
        return JSON.parse(data) as Project[];
    } catch {
        return [];
    }
};

/**
 * Save projects
 */
export const saveProjects = (projects: Project[]): void => {
    try {
        localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
    } catch (e) {
        console.error('Failed to save projects:', e);
    }
};

/**
 * Create a new project
 */
export const createProject = (name: string): Project => {
    const projects = loadProjects();
    const newProject: Project = {
        id: generateProjectId(),
        name: name.trim(),
        createdAt: new Date().toISOString(),
    };
    saveProjects([...projects, newProject]);
    return newProject;
};

/**
 * Delete a project
 */
export const deleteProject = (projectId: string): void => {
    const projects = loadProjects();
    saveProjects(projects.filter(p => p.id !== projectId));

    // Also remove assignments for this project
    const assignments = loadAssignments();
    saveAssignments(assignments.filter(a => a.projectId !== projectId));
};

/**
 * Load service-to-project assignments
 */
export const loadAssignments = (): ServiceProjectAssignment[] => {
    try {
        const data = localStorage.getItem(ASSIGNMENTS_KEY);
        if (!data) return [];
        return JSON.parse(data) as ServiceProjectAssignment[];
    } catch {
        return [];
    }
};

/**
 * Save assignments
 */
export const saveAssignments = (assignments: ServiceProjectAssignment[]): void => {
    try {
        localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(assignments));
    } catch (e) {
        console.error('Failed to save assignments:', e);
    }
};

/**
 * Assign a service to a project
 */
export const assignServiceToProject = (serviceId: string, projectId: string | null): void => {
    const assignments = loadAssignments().filter(a => a.serviceId !== serviceId);

    if (projectId) {
        assignments.push({ serviceId, projectId });
    }

    saveAssignments(assignments);
};

/**
 * Get project for a service
 */
export const getServiceProject = (serviceId: string): string | null => {
    const assignments = loadAssignments();
    const assignment = assignments.find(a => a.serviceId === serviceId);
    return assignment?.projectId || null;
};

/**
 * Get all services in a project
 */
export const getProjectServices = (projectId: string): string[] => {
    const assignments = loadAssignments();
    return assignments
        .filter(a => a.projectId === projectId)
        .map(a => a.serviceId);
};
