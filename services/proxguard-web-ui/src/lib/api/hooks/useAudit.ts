import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../client';
import { components } from '../generated/schema';

type AuditEventResponse = components['schemas']['AuditEventResponse'];

export const useAudit = (releaseId: string | undefined, limit: number = 100) => {
    return useQuery({
        queryKey: ['audit', releaseId, limit],
        queryFn: async () => {
            if (!releaseId) return [];
            const { data } = await apiClient.get<AuditEventResponse[]>('/audit', {
                params: { release_id: releaseId, limit },
            });
            return data;
        },
        enabled: !!releaseId,
        refetchInterval: () => {
            // Poll more frequently if latest event is not final, but for now fixed 3s
            return 3000;
        },
    });
};
