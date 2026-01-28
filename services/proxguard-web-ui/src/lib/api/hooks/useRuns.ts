import { useMutation, useQuery } from '@tanstack/react-query';
import { apiClient } from '../client';
import { components } from '../generated/schema';

type RunCreateRequest = components['schemas']['RunCreateRequest'];
type RunCreateResponse = components['schemas']['RunCreateResponse'];
type RunGetResponse = components['schemas']['RunGetResponse'];
type EvidenceResponse = components['schemas']['EvidenceResponse'];

export const useCreateRun = () => {
    return useMutation({
        mutationFn: async (payload: RunCreateRequest) => {
            const { data } = await apiClient.post<RunCreateResponse>('/runs', payload);
            return data;
        },
    });
};

export const useRun = (runId: string | undefined) => {
    return useQuery({
        queryKey: ['run', runId],
        queryFn: async () => {
            if (!runId) throw new Error('Run ID required');
            const { data } = await apiClient.get<RunGetResponse>(`/runs/${runId}`);
            return data;
        },
        enabled: !!runId,
        refetchInterval: (query) => {
            const status = query.state.data?.status;
            // Stop polling if passed/failed/error
            if (status === 'passed' || status === 'failed' || status === 'error') return false;
            return 1000; // Poll every 1s while running
        },
    });
};

export const useRunEvidence = (runId: string | undefined) => {
    return useQuery({
        queryKey: ['run', runId, 'evidence'],
        queryFn: async () => {
            if (!runId) throw new Error('Run ID required');
            const { data } = await apiClient.get<EvidenceResponse>(`/runs/${runId}/evidence`);
            return data;
        },
        enabled: !!runId,
    });
};
