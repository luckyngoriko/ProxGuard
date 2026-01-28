import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../client';
// import { components } from '../generated/schema'; // Ensure this path is correct

export const useHealth = () => {
    return useQuery({
        queryKey: ['health'],
        queryFn: async () => {
            const { data } = await apiClient.get('/health');
            return data;
        },
        refetchInterval: 30000, // Check every 30s
    });
};
