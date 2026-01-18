import { z } from "zod";
import { Decimal } from "@prisma/client/runtime/library";
import {
    createTRPCRouter,
    publicProcedure,
    protectedProcedure,
    advisorProcedure,
} from "../trpc";
import { updateAdvisorMetrics } from "@/lib/metrics";
import { TwelveDataService } from "@/services/TwelveDataService";

export const tradeRouter = createTRPCRouter({
    test: publicProcedure.query(() => {
        return "Trade router is alive";
    }),
    // Publish a new trade (advisor only)
    publish: advisorProcedure
        .input(
            z.object({
                symbol: z.string().min(1).max(20),
                direction: z.enum(["BUY", "SELL"]),
                targetPrice: z.number().positive(),
                stopLoss: z.number().positive(),
                quantity: z.number().int().positive().optional(),
                notes: z.string().max(500).optional(),
            })
        )
        .mutation(async ({ ctx, input }) => {
            const advisor = await ctx.prisma.advisor.findUnique({
                where: { userId: ctx.session.user.id },
            });

            if (!advisor) throw new Error("Advisor not found");

            // Fetch Live Price for Entry Lock
            const quote = await TwelveDataService.getInstance().getQuote(input.symbol);
            const entryPrice = quote?.price || 0;

            if (entryPrice === 0) throw new Error("Could not fetch live market price for symbol.");

            // Validation
            if (input.direction === "BUY") {
                if (input.targetPrice <= entryPrice) throw new Error("Target must be higher than entry");
                if (input.stopLoss >= entryPrice) throw new Error("SL must be lower than entry");
            } else {
                if (input.targetPrice >= entryPrice) throw new Error("Target must be lower than entry");
                if (input.stopLoss <= entryPrice) throw new Error("SL must be higher than entry");
            }

            const trade = await ctx.prisma.trade.create({
                data: {
                    advisorId: advisor.id,
                    symbol: input.symbol.toUpperCase(),
                    direction: input.direction,
                    entryPrice: new Decimal(entryPrice),
                    targetPrice: new Decimal(input.targetPrice),
                    stopLoss: new Decimal(input.stopLoss),
                    quantity: input.quantity,
                    notes: input.notes,
                },
            });

            await ctx.prisma.advisor.update({
                where: { id: advisor.id },
                data: { totalTrades: { increment: 1 } },
            });

            return trade;
        }),

    // Close a trade (Advisor only - closes the global signal)
    close: advisorProcedure
        .input(z.object({ tradeId: z.string() }))
        .mutation(async ({ ctx, input }) => {
            const advisor = await ctx.prisma.advisor.findUnique({
                where: { userId: ctx.session.user.id },
            });

            if (!advisor) throw new Error("Advisor not found");

            const trade = await ctx.prisma.trade.findUnique({
                where: { id: input.tradeId },
            });

            if (!trade) throw new Error("Trade not found");
            if (trade.advisorId !== advisor.id) throw new Error("You can only close your own trades");
            if (trade.status !== "OPEN") throw new Error("Trade is not open");

            // Check price
            let closePrice = 0;
            try {
                const quote = await TwelveDataService.getInstance().getQuote(trade.symbol);
                closePrice = quote?.price || 0;
            } catch (e) {
                console.warn("Failed to fetch live price, using entry price as fallback or 0");
            }

            // Allow closing even if price fails fetching (optional fallback logic, or strict)
            // For now, let's error if strictly 0
            if (closePrice === 0) throw new Error("Could not fetch live price. Try again.");

            const entry = Number(trade.entryPrice);
            const pnl = trade.direction === "BUY"
                ? (closePrice - entry) * (trade.quantity || 1)
                : (entry - closePrice) * (trade.quantity || 1);

            return ctx.prisma.trade.update({
                where: { id: input.tradeId },
                data: {
                    status: "CLOSED",
                    closePrice: new Decimal(closePrice),
                    closeTime: new Date(),
                    closedPl: new Decimal(pnl),
                    resolvedAt: new Date(),
                },
            });
        }),

    // Get current advisor's trades
    getMyTrades: advisorProcedure.query(async ({ ctx }) => {
        const advisor = await ctx.prisma.advisor.findUnique({
            where: { userId: ctx.session.user.id },
        });
        if (!advisor) return [];

        return ctx.prisma.trade.findMany({
            where: { advisorId: advisor.id },
            orderBy: { timestamp: "desc" },
        });
    }),

    // Copy a trade (investor)
    copy: protectedProcedure
        .input(z.object({ tradeId: z.string() }))
        .mutation(async ({ ctx, input }) => {
            await ctx.prisma.trade.update({
                where: { id: input.tradeId },
                data: {
                    copiedByUsers: { connect: { id: ctx.session.user.id } },
                },
            });
            return { success: true };
        }),

    // Close a copied trade (investor)
    closeTrade: protectedProcedure
        .input(z.object({
            tradeId: z.string(),
            closePrice: z.number().optional()
        }))
        .mutation(async ({ ctx, input }) => {
            const trade = await ctx.prisma.trade.findUnique({
                where: { id: input.tradeId },
            });

            if (!trade || trade.status !== "OPEN") throw new Error("Trade not available");

            let closePrice = input.closePrice;
            if (!closePrice) {
                const quote = await TwelveDataService.getInstance().getQuote(trade.symbol);
                closePrice = quote?.price || 0;
            }

            if (closePrice === 0) throw new Error("Market closed or data unavailable");

            const entry = Number(trade.entryPrice);
            const pnl = trade.direction === "BUY"
                ? (closePrice - entry) * (trade.quantity || 1)
                : (entry - closePrice) * (trade.quantity || 1);

            return ctx.prisma.trade.update({
                where: { id: input.tradeId },
                data: {
                    status: "CLOSED",
                    closePrice: new Decimal(closePrice),
                    closeTime: new Date(),
                    closedPl: new Decimal(pnl),
                    resolvedAt: new Date(),
                },
            });
        }),

    getSignalsFeed: publicProcedure
        .input(z.object({ limit: z.number().optional() }).optional())
        .query(async ({ ctx, input }) => {
            console.log(`[Trade Router] getSignalsFeed called`);
            try {
                const trades = await ctx.prisma.trade.findMany({
                    // where: { status: "OPEN" }, // Relaxed for debugging
                    include: {
                        advisor: {
                            include: {
                                user: {
                                    select: { name: true, image: true }
                                }
                            }
                        }
                    },
                    orderBy: { timestamp: "desc" },
                    take: input?.limit ?? 50,
                });
                console.log(`[Trade Router] getSignalsFeed found ${trades.length} trades`);
                return trades;
            } catch (error) {
                console.error(`[Trade Router] getSignalsFeed error:`, error);
                throw error;
            }
        }),

    getMyCopiedTrades: publicProcedure
        .input(z.any().optional())
        .query(async ({ ctx }) => {
            // Since it's public, we might not have user.id, so we fallback to a test user or just return [] if no session
            const userId = ctx.session?.user?.id;
            console.log(`[Trade Router] getMyCopiedTrades called for user ${userId}`);
            if (!userId) return [];

            try {
                const trades = await ctx.prisma.trade.findMany({
                    where: {
                        copiedByUsers: { some: { id: userId } }
                    },
                    include: {
                        advisor: {
                            include: {
                                user: {
                                    select: { name: true, image: true }
                                }
                            }
                        }
                    },
                    orderBy: { timestamp: "desc" },
                });
                console.log(`[Trade Router] getMyCopiedTrades found ${trades.length} trades`);
                return trades;
            } catch (error) {
                console.error(`[Trade Router] getMyCopiedTrades error:`, error);
                throw error;
            }
        }),
});
