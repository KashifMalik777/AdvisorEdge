import prisma from "./prisma";
import { Decimal } from "@prisma/client/runtime/library";

export interface MetricsResult {
    accuracy: number;
    roi: number;
    risk: number;
    trustScore: number;
    winRate: number;
    totalTrades: number;
    maxDrawdown: number;
}

/**
 * Calculate Trust Score for an advisor
 * TRUST_SCORE = 0.4 × accuracy + 0.35 × (roi/20) + 0.25 × (1 - risk)
 */
export function calculateTrustScore(accuracy: number, roi: number, risk: number): number {
    const normalizedROI = Math.min(roi / 20, 1); // Cap ROI contribution at 20%
    const normalizedRisk = Math.max(0, Math.min(1, risk)); // Ensure risk is between 0-1

    const score = 0.4 * accuracy + 0.35 * normalizedROI + 0.25 * (1 - normalizedRisk);
    return Math.round(score * 100) / 10; // Scale to 0-10 with one decimal
}

/**
 * Calculate all metrics for an advisor
 */
export async function calculateAdvisorMetrics(advisorId: string): Promise<MetricsResult> {
    const trades = await prisma.trade.findMany({
        where: { advisorId },
        orderBy: { timestamp: "desc" },
    });

    const closedTrades = trades.filter((t) => t.status !== "OPEN");
    const totalTrades = trades.length;
    const wins = closedTrades.filter((t) => t.status === "HIT_TARGET").length;

    // Accuracy: wins / total closed trades
    const accuracy = closedTrades.length > 0 ? wins / closedTrades.length : 0;
    const winRate = accuracy * 100;

    // ROI: Average P&L percentage
    let totalROI = 0;
    const returns: number[] = [];

    for (const trade of closedTrades) {
        if (trade.outcomePnl && trade.entryPrice) {
            const entryPrice = Number(trade.entryPrice);
            const pnl = Number(trade.outcomePnl);
            const roiPercent = (pnl / entryPrice) * 100;
            totalROI += roiPercent;
            returns.push(roiPercent);
        }
    }

    const avgROI = closedTrades.length > 0 ? totalROI / closedTrades.length : 0;

    // Risk: Standard deviation of returns OR max drawdown
    let risk = 0;
    let maxDrawdown = 0;

    if (returns.length > 1) {
        // Calculate standard deviation
        const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
        const squaredDiffs = returns.map((r) => Math.pow(r - mean, 2));
        const variance = squaredDiffs.reduce((a, b) => a + b, 0) / returns.length;
        const stdDev = Math.sqrt(variance);

        // Normalize standard deviation (assuming max reasonable stdDev is 30%)
        risk = Math.min(stdDev / 30, 1);

        // Calculate max drawdown
        let peak = 0;
        let cumulativeReturn = 0;
        for (const ret of returns) {
            cumulativeReturn += ret;
            if (cumulativeReturn > peak) peak = cumulativeReturn;
            const drawdown = peak - cumulativeReturn;
            if (drawdown > maxDrawdown) maxDrawdown = drawdown;
        }
    }

    const trustScore = calculateTrustScore(accuracy, avgROI, risk);

    return {
        accuracy,
        roi: avgROI,
        risk,
        trustScore,
        winRate,
        totalTrades,
        maxDrawdown,
    };
}

/**
 * Update metrics for a specific advisor in the database
 */
export async function updateAdvisorMetrics(advisorId: string): Promise<void> {
    const metrics = await calculateAdvisorMetrics(advisorId);

    await prisma.$transaction([
        prisma.advisor.update({
            where: { id: advisorId },
            data: {
                trustScore: metrics.trustScore,
                totalTrades: metrics.totalTrades,
                winRate: metrics.winRate,
                avgROI: metrics.roi,
                maxDrawdown: metrics.maxDrawdown,
            },
        }),
        prisma.metric.upsert({
            where: { advisorId },
            create: {
                advisorId,
                accuracy: metrics.accuracy,
                roi: metrics.roi,
                risk: metrics.risk,
            },
            update: {
                accuracy: metrics.accuracy,
                roi: metrics.roi,
                risk: metrics.risk,
            },
        }),
    ]);
}

/**
 * Update metrics for all advisors
 */
export async function updateAllAdvisorMetrics(): Promise<void> {
    const advisors = await prisma.advisor.findMany({ select: { id: true } });

    for (const advisor of advisors) {
        await updateAdvisorMetrics(advisor.id);
    }
}
