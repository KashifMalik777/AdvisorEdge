import { z } from "zod";
import bcrypt from "bcryptjs";
import { createTRPCRouter, publicProcedure, protectedProcedure } from "../trpc";

export const userRouter = createTRPCRouter({
    // Register a new user
    register: publicProcedure
        .input(
            z.object({
                email: z.string().email(),
                password: z.string().min(6),
                name: z.string().min(2),
                role: z.enum(["INVESTOR", "ADVISOR"]),
                tradingStyle: z.enum(["INTRADAY", "SWING", "POSITIONAL", "OPTIONS"]).optional(),
            })
        )
        .mutation(async ({ ctx, input }) => {
            // Check if email exists
            const existing = await ctx.prisma.user.findUnique({
                where: { email: input.email },
            });

            if (existing) {
                throw new Error("Email already registered");
            }

            // Hash password
            const hashedPassword = await bcrypt.hash(input.password, 12);

            // Create user
            const user = await ctx.prisma.user.create({
                data: {
                    email: input.email,
                    password: hashedPassword,
                    name: input.name,
                    role: input.role,
                    isVerified: false,
                    kycStatus: "NOT_SUBMITTED",
                },
            });

            // If advisor, create advisor profile
            if (input.role === "ADVISOR" && input.tradingStyle) {
                await ctx.prisma.advisor.create({
                    data: {
                        userId: user.id,
                        tradingStyle: input.tradingStyle,
                    },
                });
            }

            return { success: true, userId: user.id };
        }),

    // Get current user profile
    getProfile: protectedProcedure
        .input(z.any().optional())
        .query(async ({ ctx }) => {
            const user = await ctx.prisma.user.findUnique({
                where: { id: ctx.session.user.id },
                include: {
                    advisor: {
                        include: {
                            metrics: true,
                        },
                    },
                },
            });

            return user;
        }),

    // Update profile
    updateProfile: protectedProcedure
        .input(
            z.object({
                name: z.string().min(2).optional(),
                image: z.string().url().optional(),
            })
        )
        .mutation(async ({ ctx, input }) => {
            const user = await ctx.prisma.user.update({
                where: { id: ctx.session.user.id },
                data: input,
            });

            return user;
        }),

    // Submit KYC (Investor)
    submitKyc: protectedProcedure
        .input(z.object({
            panCardUrl: z.string().url(),
            aadhaarCardUrl: z.string().url(),
        }))
        .mutation(async ({ ctx, input }) => {
            return ctx.prisma.user.update({
                where: { id: ctx.session.user.id },
                data: {
                    panCardUrl: input.panCardUrl,
                    aadhaarCardUrl: input.aadhaarCardUrl,
                    kycStatus: "PENDING",
                },
            });
        }),
});
