"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown } from "lucide-react";
import { TwelveDataService } from "@/services/TwelveDataService";

interface TickerItem {
    symbol: string;
    price: number;
    change: number;
    changePercent: number;
}

export function MarketTicker() {
    const [indices, setIndices] = useState<any>({
        nifty50: { price: 24850.50, change: 1.25 },
        sensex: { price: 81250.75, change: -0.45 },
        banknifty: { price: 52100.00, change: 0.85 }
    });

    useEffect(() => {
        const fetchIndices = async () => {
            try {
                const response = await fetch('/api/market/indices');
                if (response.ok) {
                    const data = await response.json();
                    setIndices(data);
                }
            } catch (error) {
                console.error("Indices refresh error:", error);
            }
        };

        fetchIndices();
        const interval = setInterval(fetchIndices, 30000); // 30s Polling
        return () => clearInterval(interval);
    }, []);

    const tickerItemsList = [
        { symbol: "Nifty 50", ...indices.nifty50 },
        { symbol: "Sensex", ...indices.sensex },
        { symbol: "BankNifty", ...indices.banknifty }
    ];

    // Triple the items for seamless infinite scroll
    const tickerItems = [...tickerItemsList, ...tickerItemsList, ...tickerItemsList];

    return (
        <div className="relative overflow-hidden bg-[#0a0e1a]/80 backdrop-blur-md border-b border-gray-800/50 h-10 flex items-center z-40">
            <div className="absolute left-0 top-0 bottom-0 w-20 bg-gradient-to-r from-[#0a0e1a] to-transparent z-10" />
            <div className="absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-l from-[#0a0e1a] to-transparent z-10" />

            <motion.div
                className="flex gap-12 whitespace-nowrap"
                animate={{ x: ["0%", "-33.33%"] }}
                transition={{
                    x: {
                        duration: 20,
                        repeat: Infinity,
                        ease: "linear",
                    },
                }}
            >
                {tickerItems.map((item, index) => (
                    <div
                        key={`${item.symbol}-${index}`}
                        className="flex items-center gap-3 px-4 border-r border-gray-800/50 last:border-r-0"
                    >
                        <span className="font-extrabold text-gray-500 text-[10px] uppercase tracking-widest">
                            {item.symbol}
                        </span>
                        <span className="text-white font-mono text-xs font-black">
                            {item.price?.toLocaleString("en-IN", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                            })}
                        </span>
                        <div
                            className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${item.change >= 0
                                ? "bg-green-500/10 text-green-500"
                                : "bg-red-500/10 text-red-500"
                                }`}
                        >
                            {item.change >= 0 ? "▲" : "▼"}
                            {item.change >= 0 ? "+" : ""}
                            {Number(item.change).toFixed(2)}%
                        </div>
                    </div>
                ))}
            </motion.div>
        </div>
    );
}
