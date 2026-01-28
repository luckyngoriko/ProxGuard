import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface ServiceState {
    releaseIds: string[];
    trackRelease: (id: string) => void;
    untrackRelease: (id: string) => void;
}

export const useServiceStore = create<ServiceState>()(
    persist(
        (set) => ({
            releaseIds: [],
            trackRelease: (id) => set((state) => ({
                releaseIds: state.releaseIds.includes(id) ? state.releaseIds : [id, ...state.releaseIds]
            })),
            untrackRelease: (id) => set((state) => ({
                releaseIds: state.releaseIds.filter((r) => r !== id)
            })),
        }),
        {
            name: 'proxguard-services',
        }
    )
);
