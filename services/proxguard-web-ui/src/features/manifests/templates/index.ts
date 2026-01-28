export type ManifestTemplateType = 'static' | 'blog' | 'container';

export interface ManifestTemplate {
    id: ManifestTemplateType;
    title: string;
    description: string;
    icon: string;
    defaultManifest: (config: ManifestConfig) => ServiceManifest;
}

export interface ManifestConfig {
    name: string;
    project?: string;
    image?: string;
    runtime?: 'docker' | 'kubernetes' | 'nomad';
    ports?: PortConfig[];
    env?: Record<string, string>;
}

export interface PortConfig {
    container: number;
    host?: number;
    protocol?: 'TCP' | 'UDP';
    public?: boolean;
}

export interface ServiceManifest {
    apiVersion: 'proxguard.io/v1';
    kind: 'Service';
    metadata: {
        name: string;
        project?: string;
    };
    spec: {
        runtime: {
            type: 'docker' | 'kubernetes' | 'nomad';
        };
        image: string;
        ports?: PortConfig[];
        env?: Record<string, string>;
        healthcheck?: {
            path: string;
            port: number;
            interval: number;
        };
    };
}

export const templates: ManifestTemplate[] = [
    {
        id: 'static',
        title: 'Static Website',
        description: 'For portfolios, landing pages, and HTML.',
        icon: 'Code',
        defaultManifest: (config) => ({
            apiVersion: 'proxguard.io/v1',
            kind: 'Service',
            metadata: {
                name: config.name || 'my-static-site',
                project: config.project || 'default',
            },
            spec: {
                runtime: { type: config.runtime || 'docker' },
                image: 'nginx:alpine',
                ports: config.ports || [{ container: 80, host: 80, protocol: 'TCP', public: true }],
                env: config.env,
            }
        }),
    },
    {
        id: 'blog',
        title: 'Blog / CMS',
        description: 'WordPress, Ghost, or a content site.',
        icon: 'PenTool',
        defaultManifest: (config) => ({
            apiVersion: 'proxguard.io/v1',
            kind: 'Service',
            metadata: {
                name: config.name || 'my-blog',
                project: config.project || 'default',
            },
            spec: {
                runtime: { type: config.runtime || 'docker' },
                image: 'ghost:5',
                ports: config.ports || [{ container: 2368, host: 80, protocol: 'TCP', public: true }],
                env: {
                    url: `https://${config.name || 'my-blog'}.proxguard.site`,
                    ...config.env,
                },
            }
        }),
    },
    {
        id: 'container',
        title: 'Custom Container',
        description: 'Any Docker image for advanced users.',
        icon: 'Box',
        defaultManifest: (config) => ({
            apiVersion: 'proxguard.io/v1',
            kind: 'Service',
            metadata: {
                name: config.name || 'my-app',
                project: config.project || 'default',
            },
            spec: {
                runtime: { type: config.runtime || 'docker' },
                image: config.image || 'hello-world',
                ports: config.ports || [{ container: 80, protocol: 'TCP' }],
                env: config.env,
            }
        }),
    },
];
