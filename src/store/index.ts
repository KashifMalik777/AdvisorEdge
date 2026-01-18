import { create } from "zustand";
import { persist } from "zustand/middleware";

// Simplified Advisor type for the store
interface AdvisorData {
    id: string;
    tradingStyle: string;
    trustScore: number;
    avgROI: number;
    winRate: number;
    maxDrawdown: number;
    totalTrades: number;
    user: {
        name: string | null;
        image: string | null;
    };
    _count?: {
        subscriptions: number;
        trades: number;
    };
}

interface CompareState {
    compareList: AdvisorData[];
    addToCompare: (advisor: AdvisorData) => void;
    // Alias for removeFromCompare to match component usage
    removeAdvisor: (advisorId: string) => void;
    removeFromCompare: (advisorId: string) => void;
    clearCompare: () => void;
    isInCompare: (advisorId: string) => boolean;
}

export const useCompareStore = create<CompareState>()(
    persist(
        (set, get) => ({
            compareList: [],
            addToCompare: (advisor) => {
                const current = get().compareList;
                if (current.length < 5 && !current.some((a) => a.id === advisor.id)) {
                    set({ compareList: [...current, advisor] });
                }
            },
            removeFromCompare: (advisorId) => {
                set({ compareList: get().compareList.filter((a) => a.id !== advisorId) });
            },
            // Add alias implementation
            removeAdvisor: (advisorId) => {
                set({ compareList: get().compareList.filter((a) => a.id !== advisorId) });
            },
            clearCompare: () => {
                set({ compareList: [] });
            },
            isInCompare: (advisorId) => {
                return get().compareList.some((a) => a.id === advisorId);
            },
        }),
        {
            name: "compare-storage",
        }
    )
);

interface UIState {
    isSidebarOpen: boolean;
    toggleSidebar: () => void;
    setSidebarOpen: (open: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
    isSidebarOpen: true,
    toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
    setSidebarOpen: (open) => set({ isSidebarOpen: open }),
}));
