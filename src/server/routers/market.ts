import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "../trpc";
import { SUPPORTED_STOCKS, getCurrentPrice } from "@/lib/market";
import { TwelveDataService } from "@/services/TwelveDataService";

export const marketRouter = createTRPCRouter({
    // Get all supported stocks
    getNSEStocks: publicProcedure
        .input(z.any().optional())
        .query(() => {
            return SUPPORTED_STOCKS;
        }),

    // Get live price via Twelve Data
    getStockPrice: publicProcedure
        .input(z.object({ symbol: z.string() }))
        .query(async ({ input }) => {
            try {
                const quote = await TwelveDataService.getInstance().getQuote(input.symbol);
                if (quote) {
                    return {
                        symbol: quote.symbol,
                        price: quote.price,
                        change: quote.change,
                        changePercent: quote.change_percent,
                        volume: 0, // Quote endpoint might not have volume in free
                        open: quote.price,
                        high: quote.price,
                        low: quote.price,
                    };
                }
            } catch (err) {
                console.error("[TRPC Market] Twelve Data Quote Failed", err);
            }

            // Fallback to simulation
            const stock = SUPPORTED_STOCKS.find((s) => s.symbol === input.symbol);
            const price = stock ? stock.basePrice : getCurrentPrice(input.symbol);

            return {
                symbol: input.symbol,
                price,
                change: 0,
                changePercent: 0,
                volume: 0,
                open: price,
                high: price,
                low: price,
            };
        }),

    // Get symbols for selectors
    getSymbols: publicProcedure
        .input(z.any().optional())
        .query(() => {
            return SUPPORTED_STOCKS.map((s) => ({
                label: `${s.symbol} - ${s.name}`,
                value: s.symbol,
                symbol: s.symbol,
                name: s.name,
            }));
        }),
});
