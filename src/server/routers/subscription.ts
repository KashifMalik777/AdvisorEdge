import { z } from "zod";
import {
    createTRPCRouter,
    publicProcedure,
    protectedProcedure,
} from "../trpc";

export const subscriptionRouter = createTRPCRouter({
    // Subscribe to an advisor
    subscribe: protectedProcedure
        .input(
            z.object({
                advisorId: z.string(),
                paymentId: z.string().optional(), // Mock Stripe payment ID
            })
        )
        .mutation(async ({ ctx, input }) => {
            // Check if already subscribed
            const existing = await ctx.prisma.subscription.findUnique({
                where: {
                    investorId_advisorId: {
                        investorId: ctx.session.user.id,
                        advisorId: input.advisorId,
                    },
                },
            });

            if (existing && existing.status === "ACTIVE") {
                throw new Error("Already subscribed to this advisor");
            }

            // Create or reactivate subscription
            const subscription = await ctx.prisma.subscription.upsert({
                where: {
                    investorId_advisorId: {
                        investorId: ctx.session.user.id,
                        advisorId: input.advisorId,
                    },
                },
                create: {
                    investorId: ctx.session.user.id,
                    advisorId: input.advisorId,
                    paymentId: input.paymentId ?? `mock_${Date.now()}`,
                    status: "ACTIVE",
                    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
                },
                update: {
                    status: "ACTIVE",
                    paymentId: input.paymentId ?? `mock_${Date.now()}`,
                    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
                },
            });

            return subscription;
        }),

    // Unsubscribe from an advisor
    unsubscribe: protectedProcedure
        .input(z.object({ advisorId: z.string() }))
        .mutation(async ({ ctx, input }) => {
            const subscription = await ctx.prisma.subscription.update({
                where: {
                    investorId_advisorId: {
                        investorId: ctx.session.user.id,
                        advisorId: input.advisorId,
                    },
                },
                data: {
                    status: "CANCELLED",
                },
            });

            return subscription;
        }),

    // Get my subscriptions (investor)
    getMySubscriptions: protectedProcedure
        .input(z.any().optional())
        .query(async ({ ctx }) => {
            const subscriptions = await ctx.prisma.subscription.findMany({
                where: {
                    investorId: ctx.session.user.id,
                },
                include: {
                    advisor: {
                        include: {
                            user: {
                                select: {
                                    id: true,
                                    name: true,
                                    image: true,
                                },
                            },
                        },
                    },
                },
                orderBy: { createdAt: "desc" },
            });

            return subscriptions;
        }),

    // Get subscribers (advisor)
    getMySubscribers: protectedProcedure
        .input(z.any().optional())
        .query(async ({ ctx }) => {
            const advisor = await ctx.prisma.advisor.findUnique({
                where: { userId: ctx.session.user.id },
            });

            if (!advisor) {
                return [];
            }

            const subscriptions = await ctx.prisma.subscription.findMany({
                where: {
                    advisorId: advisor.id,
                    status: "ACTIVE",
                },
                include: {
                    investor: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            image: true,
                        },
                    },
                },
                orderBy: { createdAt: "desc" },
            });

            return subscriptions;
        }),

    // Check subscription status
    checkStatus: protectedProcedure
        .input(z.object({ advisorId: z.string() }))
        .query(async ({ ctx, input }) => {
            const subscription = await ctx.prisma.subscription.findUnique({
                where: {
                    investorId_advisorId: {
                        investorId: ctx.session.user.id,
                        advisorId: input.advisorId,
                    },
                },
            });

            return {
                isSubscribed: subscription?.status === "ACTIVE",
                subscription,
            };
        }),
});
