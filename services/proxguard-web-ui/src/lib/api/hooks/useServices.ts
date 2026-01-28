import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../client';
import { components } from '../generated/schema';

type ServiceResponse = components['schemas']['ServiceResponse'];

export const useServices = (limit: number = 20) => {
    return useQuery({
        queryKey: ['services', limit],
        queryFn: async () => {
            const { data } = await apiClient.get<ServiceResponse[]>('/services', {
                params: { limit },
            });
            return data;
        },
        refetchInterval: 5000, // Poll every 5s for dashboard
    });
};


// T-445: Service Action Response
interface ServiceActionResponse {
    action: string;
    service_id: string;
    release_id: string;
    status: string;
    message: string;
}

interface ServiceSettingsUpdate {
    replicas?: number;
    env?: Record<string, string>;
    resources?: Record<string, unknown>;
}

/**
 * T-445: Hook for service actions (restart, delete, settings).
 * All operations go through the release pipeline.
 */
export const useServiceActions = () => {
    const queryClient = useQueryClient();

    const restart = useMutation({
        mutationFn: async (serviceId: string) => {
            const { data } = await apiClient.post<ServiceActionResponse>(
                `/services/${serviceId}/restart`,
                { reason: 'User initiated restart' }
            );
            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['services'] });
            queryClient.invalidateQueries({ queryKey: ['releases'] });
        },
    });

    const deleteService = useMutation({
        mutationFn: async (serviceId: string) => {
            const { data } = await apiClient.delete<ServiceActionResponse>(
                `/services/${serviceId}`,
                { data: { reason: 'User initiated delete' } }
            );
            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['services'] });
            queryClient.invalidateQueries({ queryKey: ['releases'] });
        },
    });

    const updateSettings = useMutation({
        mutationFn: async ({ serviceId, settings }: { serviceId: string; settings: ServiceSettingsUpdate }) => {
            const { data } = await apiClient.patch<ServiceActionResponse>(
                `/services/${serviceId}`,
                settings
            );
            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['services'] });
            queryClient.invalidateQueries({ queryKey: ['releases'] });
        },
    });

    return { restart, deleteService, updateSettings };
};
