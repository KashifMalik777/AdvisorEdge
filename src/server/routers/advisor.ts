import { z } from "zod";
import {
    createTRPCRouter,
    publicProcedure,
    protectedProcedure,
    advisorProcedure,
    adminProcedure,
} from "../trpc";
import { updateAdvisorMetrics } from "@/lib/metrics";

export const advisorRouter = createTRPCRouter({
    // Get all advisors (public marketplace)
    getAll: publicProcedure
        .input(
            z.object({
                style: z.enum(["INTRADAY", "SWING", "POSITIONAL", "OPTIONS"]).optional(),
                minTrustScore: z.number().optional(),
                minROI: z.number().optional(),
                riskLevel: z.enum(["Low", "Medium", "High"]).optional(),
                search: z.string().optional(),
                limit: z.number().min(1).max(50).default(20),
                cursor: z.string().optional(),
            }).optional()
        )
        .query(async ({ ctx, input }) => {
            const where: any = {
                user: { isVerified: true },
            };

            if (input?.style) {
                where.tradingStyle = input.style;
            }

            if (input?.minTrustScore) {
                where.trustScore = { gte: input.minTrustScore };
            }

            if (input?.minROI) {
                where.avgROI = { gte: input.minROI };
            }

            if (input?.riskLevel) {
                const riskRanges = {
                    Low: { maxDrawdown: { lt: 10 } },
                    Medium: { maxDrawdown: { gte: 10, lt: 20 } },
                    High: { maxDrawdown: { gte: 20 } },
                };
                Object.assign(where, riskRanges[input.riskLevel]);
            }

            if (input?.search) {
                where.OR = [
                    { user: { name: { contains: input.search, mode: "insensitive" } } },
                    { bio: { contains: input.search, mode: "insensitive" } },
                ];
            }

            const advisors = await ctx.prisma.advisor.findMany({
                where,
                take: (input?.limit ?? 20) + 1,
                cursor: input?.cursor ? { id: input.cursor } : undefined,
                orderBy: { trustScore: "desc" },
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            image: true,
                            isVerified: true,
                        },
                    },
                    _count: {
                        select: { subscriptions: true, trades: true },
                    },
                },
            });

            let nextCursor: string | undefined;
            if (advisors.length > (input?.limit ?? 20)) {
                const nextItem = advisors.pop();
                nextCursor = nextItem?.id;
            }

            return { advisors, nextCursor };
        }),

    // Get single advisor by ID
    getById: publicProcedure
        .input(z.object({ id: z.string() }))
        .query(async ({ ctx, input }) => {
            const advisor = await ctx.prisma.advisor.findUnique({
                where: { id: input.id },
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            image: true,
                            isVerified: true,
                            createdAt: true,
                        },
                    },
                    trades: {
                        orderBy: { timestamp: "desc" },
                        take: 20,
                    },
                    metrics: true,
                    _count: {
                        select: { subscriptions: true, trades: true },
                    },
                },
            });

            return advisor;
        }),

    // Get current advisor's dashboard data
    getDashboard: advisorProcedure
        .input(z.any().optional())
        .query(async ({ ctx }) => {
            const advisor = await ctx.prisma.advisor.findUnique({
                where: { userId: ctx.session.user.id },
                include: {
                    trades: {
                        orderBy: { timestamp: "desc" },
                    },
                    subscriptions: {
                        include: {
                            investor: {
                                select: { id: true, name: true, email: true },
                            },
                        },
                    },
                    metrics: true,
                },
            });

            return advisor;
        }),

    // Get stats for dashboard (flattened)
    getStats: advisorProcedure
        .input(z.any().optional())
        .query(async ({ ctx }) => {
            const advisor = await ctx.prisma.advisor.findUnique({
                where: { userId: ctx.session.user.id },
                include: {
                    metrics: true,
                    _count: {
                        select: { subscriptions: true, trades: true },
                    },
                },
            });

            if (!advisor) throw new Error("Advisor not found");

            return {
                totalTrades: advisor.totalTrades,
                winRate: advisor.winRate,
                subscribers: advisor._count.subscriptions,
                roi: advisor.avgROI,
            };
        }),

    // Update advisor profile
    updateProfile: advisorProcedure
        .input(
            z.object({
                bio: z.string().max(1000).optional(),
                profilePic: z.string().url().optional(),
                tradingStyle: z.enum(["INTRADAY", "SWING", "POSITIONAL", "OPTIONS"]).optional(),
            })
        )
        .mutation(async ({ ctx, input }) => {
            const advisor = await ctx.prisma.advisor.update({
                where: { userId: ctx.session.user.id },
                data: input,
            });

            return advisor;
        }),

    // Get leaderboard
    getLeaderboard: publicProcedure
        .input(
            z.object({
                sortBy: z.enum(["trustScore", "winRate", "avgROI", "totalTrades"]).default("trustScore"),
                limit: z.number().min(1).max(100).default(50),
            }).optional()
        )
        .query(async ({ ctx, input }) => {
            const advisors = await ctx.prisma.advisor.findMany({
                where: {
                    user: { isVerified: true },
                    totalTrades: { gt: 0 },
                },
                orderBy: { [input?.sortBy ?? "trustScore"]: "desc" },
                take: input?.limit ?? 50,
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            image: true,
                        },
                    },
                },
            });

            return advisors;
        }),

    // Get pending verification requests (admin)
    getPendingVerifications: adminProcedure
        .input(z.any().optional())
        .query(async ({ ctx }) => {
            const pending = await ctx.prisma.user.findMany({
                where: {
                    role: "ADVISOR",
                    isVerified: false,
                    sebiCertUrl: { not: null },
                },
                include: {
                    advisor: true,
                },
                orderBy: { createdAt: "asc" },
            });

            return pending;
        }),

    // Verify or reject advisor (admin)
    verifyAdvisor: adminProcedure
        .input(
            z.object({
                userId: z.string(),
                approve: z.boolean(),
            })
        )
        .mutation(async ({ ctx, input }) => {
            if (input.approve) {
                await ctx.prisma.user.update({
                    where: { id: input.userId },
                    data: { isVerified: true },
                });
            } else {
                // Reject - clear SEBI cert
                await ctx.prisma.user.update({
                    where: { id: input.userId },
                    data: { sebiCertUrl: null },
                });
            }

            return { success: true };
        }),

    // Submit SEBI certificate for verification
    submitVerification: advisorProcedure
        .input(z.object({ sebiCertUrl: z.string().url() }))
        .mutation(async ({ ctx, input }) => {
            await ctx.prisma.user.update({
                where: { id: ctx.session.user.id },
                data: { sebiCertUrl: input.sebiCertUrl },
            });

            return { success: true };
        }),
});
