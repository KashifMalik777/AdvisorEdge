import { z } from "zod";
import { Decimal } from "@prisma/client/runtime/library";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import { TwelveDataService } from "@/services/TwelveDataService";

export const orderRouter = createTRPCRouter({
    // Place a new order
    placeOrder: protectedProcedure
        .input(
            z.object({
                symbol: z.string().min(1),
                side: z.enum(["buy", "sell"]),
                type: z.enum(["market", "limit"]),
                quantity: z.number().int().positive(),
                price: z.number().positive(),
                stopLoss: z.number().positive().optional(),
                target: z.number().positive().optional(),
            })
        )
        .mutation(async ({ ctx, input }) => {
            // Fetch real-time price for market execution
            let fillPriceValue = input.price;
            if (input.type === "market") {
                const quote = await TwelveDataService.getInstance().getQuote(input.symbol);
                fillPriceValue = quote?.price || input.price;
            }

            const fillPrice = new Decimal(fillPriceValue);
            const status = input.type === "market" ? "filled" : "pending";

            // Create Order
            const order = await ctx.prisma.order.create({
                data: {
                    userId: ctx.session.user.id,
                    symbol: input.symbol.toUpperCase(),
                    side: input.side,
                    type: input.type,
                    quantity: input.quantity,
                    price: new Decimal(input.price),
                    stopLoss: input.stopLoss ? new Decimal(input.stopLoss) : null,
                    target: input.target ? new Decimal(input.target) : null,
                    status,
                    fillPrice: status === "filled" ? fillPrice : null,
                    filledAt: status === "filled" ? new Date() : null,
                },
            });

            // Update Position if filled
            if (status === "filled") {
                await ctx.prisma.position.upsert({
                    where: { userId_symbol: { userId: ctx.session.user.id, symbol: input.symbol.toUpperCase() } },
                    update: {
                        quantity: { increment: input.side === "buy" ? input.quantity : -input.quantity },
                        avgPrice: fillPrice, // Simple avg for demo
                    },
                    create: {
                        userId: ctx.session.user.id,
                        symbol: input.symbol.toUpperCase(),
                        quantity: input.quantity,
                        avgPrice: fillPrice,
                    },
                });
            }

            return order;
        }),

    // Get my orders
    getMyOrders: protectedProcedure
        .input(z.any().optional())
        .query(async ({ ctx }) => {
            return ctx.prisma.order.findMany({
                where: { userId: ctx.session.user.id },
                orderBy: { createdAt: "desc" },
                take: 20,
            });
        }),

    // Get my positions with real-time unrealized P/L
    getMyPositions: protectedProcedure
        .input(z.any().optional())
        .query(async ({ ctx }) => {
            const positions = await ctx.prisma.position.findMany({
                where: { userId: ctx.session.user.id },
            });

            if (positions.length === 0) return [];

            // Batch fetch all prices in one API call
            const symbols = positions.map(p => p.symbol);
            const quotes = await TwelveDataService.getInstance().getBatchQuotes(symbols);

            const updatedPositions = positions.map((pos) => {
                const quote = quotes[pos.symbol];
                const currentPrice = quote?.price || Number(pos.avgPrice);
                const pl = (currentPrice - Number(pos.avgPrice)) * pos.quantity;

                return {
                    ...pos,
                    currentPrice,
                    unrealizedPl: new Decimal(pl),
                };
            });

            return updatedPositions;
        }),

    // Close a live position
    closePosition: protectedProcedure
        .input(z.object({ symbol: z.string() }))
        .mutation(async ({ ctx, input }) => {
            const position = await ctx.prisma.position.findUnique({
                where: { userId_symbol: { userId: ctx.session.user.id, symbol: input.symbol } },
            });

            if (!position) throw new Error("No open position for this symbol");

            const quote = await TwelveDataService.getInstance().getQuote(input.symbol);
            const closePrice = quote?.price || Number(position.avgPrice);

            // 1. Delete Position
            await ctx.prisma.position.delete({
                where: { id: position.id },
            });

            // 2. Create Closing Order
            const closingOrder = await ctx.prisma.order.create({
                data: {
                    userId: ctx.session.user.id,
                    symbol: input.symbol,
                    side: position.quantity > 0 ? "sell" : "buy",
                    type: "market",
                    quantity: Math.abs(position.quantity),
                    price: new Decimal(closePrice),
                    status: "filled",
                    fillPrice: new Decimal(closePrice),
                    filledAt: new Date(),
                },
            });

            return closingOrder;
        }),
});
