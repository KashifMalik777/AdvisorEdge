import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface Nominee {
    id: string;
    name: string;
    relation: string;
    dob: string;
    allocation: number;
}

export interface UserProfile {
    name: string;
    email: string;
    mobile: string;
    dob: string;
}

export interface StockData {
    symbol: string;
    name: string;
    price: number;
    changePercent: number;
}

interface TradeState {
    profile: UserProfile;
    nominees: Nominee[];
    watchlist: string[]; // List of symbols
    marketData: Record<string, StockData>; // Mock market data

    // Actions
    updateProfile: (data: Partial<UserProfile>) => void;
    upsertNominee: (nominee: Nominee) => void;
    removeNominee: (id: string) => void;
    toggleWatchlist: (symbol: string) => void;
}

// Mock initial data
const INITIAL_MARKET_DATA: Record<string, StockData> = {
    "RELIANCE": { symbol: "RELIANCE", name: "Reliance Industries", price: 2450.50, changePercent: 1.2 },
    "TCS": { symbol: "TCS", name: "Tata Consultancy Services", price: 3500.00, changePercent: -0.5 },
    "INFY": { symbol: "INFY", name: "Infosys Ltd", price: 1450.25, changePercent: 0.8 },
    "HDFCBANK": { symbol: "HDFCBANK", name: "HDFC Bank", price: 1600.00, changePercent: -0.2 },
    "ITC": { symbol: "ITC", name: "ITC Limited", price: 450.00, changePercent: 1.5 },
};

export const useTradeStore = create<TradeState>()(
    persist(
        (set, get) => ({
            profile: {
                name: "",
                email: "",
                mobile: "",
                dob: "",
            },
            nominees: [],
            watchlist: ["RELIANCE", "TCS"], // Default watchlist
            marketData: INITIAL_MARKET_DATA,

            updateProfile: (data) =>
                set((state) => ({
                    profile: { ...state.profile, ...data },
                })),

            upsertNominee: (nominee) =>
                set((state) => {
                    const exists = state.nominees.find((n) => n.id === nominee.id);
                    if (exists) {
                        return {
                            nominees: state.nominees.map((n) =>
                                n.id === nominee.id ? nominee : n
                            ),
                        };
                    }
                    return { nominees: [...state.nominees, nominee] };
                }),

            removeNominee: (id) =>
                set((state) => ({
                    nominees: state.nominees.filter((n) => n.id !== id),
                })),

            toggleWatchlist: (symbol) =>
                set((state) => {
                    const list = state.watchlist;
                    if (list.includes(symbol)) {
                        return { watchlist: list.filter((s) => s !== symbol) };
                    }
                    return { watchlist: [...list, symbol] };
                }),
        }),
        {
            name: "trade-storage", // localstorage key
        }
    )
);
