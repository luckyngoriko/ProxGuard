import { useMutation, useQuery } from '@tanstack/react-query';
import { apiClient } from '../client';
import { components } from '../generated/schema';

type CreateReleaseRequest = components['schemas']['CreateReleaseRequest'];
type CreateReleaseResponse = components['schemas']['CreateReleaseResponse'];
type ReleaseResponse = components['schemas']['ReleaseResponse'];
type SubmitReleaseResponse = components['schemas']['SubmitReleaseResponse'];

export const useCreateRelease = () => {
    return useMutation({
        mutationFn: async (payload: CreateReleaseRequest) => {
            const { data } = await apiClient.post<CreateReleaseResponse>('/releases', payload);
            return data;
        },
    });
};

export const useRelease = (releaseId: string | undefined) => {
    return useQuery({
        queryKey: ['release', releaseId],
        queryFn: async () => {
            if (!releaseId) throw new Error('Release ID required');
            const { data } = await apiClient.get<ReleaseResponse>(`/releases/${releaseId}`);
            return data;
        },
        enabled: !!releaseId,
    });
};

export const useSubmitRelease = () => {
    return useMutation({
        mutationFn: async (releaseId: string) => {
            const { data } = await apiClient.post<SubmitReleaseResponse>(`/releases/${releaseId}/submit`);
            return data;
        },
    });
};
