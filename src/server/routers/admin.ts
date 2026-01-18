import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "../trpc";

export const adminRouter = createTRPCRouter({
    // Get all pending KYC requests (Investors)
    getPendingKycs: protectedProcedure
        .query(async ({ ctx }) => {
            if (ctx.session.user.role !== "ADMIN") {
                throw new Error("Unauthorized");
            }
            return ctx.prisma.user.findMany({
                where: {
                    role: "INVESTOR",
                    kycStatus: "PENDING",
                },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    panCardUrl: true,
                    aadhaarCardUrl: true,
                    createdAt: true,
                    kycStatus: true,
                    image: true
                },
                orderBy: { createdAt: "desc" },
            });
        }),

    // Verify or Reject KYC
    verifyInvestorKyc: protectedProcedure
        .input(z.object({
            userId: z.string(),
            approve: z.boolean(),
        }))
        .mutation(async ({ ctx, input }) => {
            if (ctx.session.user.role !== "ADMIN") {
                throw new Error("Unauthorized");
            }

            const { userId, approve } = input;

            return ctx.prisma.user.update({
                where: { id: userId },
                data: {
                    kycStatus: approve ? "VERIFIED" : "REJECTED",
                    isVerified: approve, // Sync isVerified boolean
                },
            });
        }),
});
