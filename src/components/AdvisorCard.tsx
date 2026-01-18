"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Star, Users, Target, Shield, Plus, Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { useCompareStore } from "@/store";

interface AdvisorCardProps {
    advisor: {
        id: string;
        tradingStyle: string;
        trustScore: number;
        winRate: number;
        avgROI: number;
        totalTrades: number;
        maxDrawdown: number;
        profilePic: string | null;
        user: {
            id: string;
            name: string | null;
            image: string | null;
        };
        _count: {
            subscriptions: number;
            trades: number;
        };
    };
}

export function AdvisorCard({ advisor }: AdvisorCardProps) {
    const { isInCompare, addToCompare, removeFromCompare } = useCompareStore();
    const inCompare = isInCompare(advisor.id);

    const getRiskLevel = (drawdown: number) => {
        if (drawdown < 10) return { level: "Low", color: "text-green-400" };
        if (drawdown < 20) return { level: "Medium", color: "text-yellow-400" };
        return { level: "High", color: "text-red-400" };
    };

    const risk = getRiskLevel(advisor.maxDrawdown);

    const styleVariant = advisor.tradingStyle.toLowerCase() as "intraday" | "swing" | "positional" | "options";

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -4 }}
            transition={{ duration: 0.3 }}
        >
            <Card className="glass-card group h-full overflow-hidden transition-all hover:border-violet-500/30">
                <CardContent className="p-6">
                    {/* Header */}
                    <div className="mb-4 flex items-start justify-between">
                        <div className="flex items-center gap-3">
                            <Avatar className="h-12 w-12 border-2 border-violet-500/20">
                                <AvatarImage src={advisor.profilePic || advisor.user.image || undefined} />
                                <AvatarFallback>
                                    {advisor.user.name?.[0]?.toUpperCase() ?? "A"}
                                </AvatarFallback>
                            </Avatar>
                            <div>
                                <h3 className="font-semibold text-white">
                                    {advisor.user.name ?? "Advisor"}
                                </h3>
                                <Badge variant={styleVariant}>{advisor.tradingStyle}</Badge>
                            </div>
                        </div>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                                inCompare ? removeFromCompare(advisor.id) : addToCompare(advisor)
                            }
                            className={inCompare ? "text-violet-400" : "text-gray-500"}
                        >
                            {inCompare ? (
                                <Check className="h-5 w-5" />
                            ) : (
                                <Plus className="h-5 w-5" />
                            )}
                        </Button>
                    </div>

                    {/* Trust Score */}
                    <div className="mb-4">
                        <div className="mb-1 flex items-center justify-between text-sm">
                            <span className="text-gray-400">Trust Score</span>
                            <span className="flex items-center gap-1 font-semibold text-white">
                                <Star className="h-4 w-4 text-amber-400" />
                                {advisor.trustScore.toFixed(1)}/10
                            </span>
                        </div>
                        <Progress value={advisor.trustScore * 10} className="h-2" />
                    </div>

                    {/* Stats Grid */}
                    <div className="mb-4 grid grid-cols-2 gap-4">
                        <div className="rounded-lg bg-gray-800/50 p-3">
                            <div className="flex items-center gap-1 text-xs text-gray-400">
                                <Target className="h-3 w-3" />
                                Win Rate
                            </div>
                            <div className="mt-1 flex items-center gap-1 text-lg font-semibold text-green-400">
                                {advisor.winRate.toFixed(1)}%
                                <TrendingUp className="h-4 w-4" />
                            </div>
                        </div>
                        <div className="rounded-lg bg-gray-800/50 p-3">
                            <div className="flex items-center gap-1 text-xs text-gray-400">
                                <TrendingUp className="h-3 w-3" />
                                Avg ROI
                            </div>
                            <div className={`mt-1 text-lg font-semibold ${advisor.avgROI >= 0 ? "text-green-400" : "text-red-400"}`}>
                                {advisor.avgROI >= 0 ? "+" : ""}{advisor.avgROI.toFixed(1)}%
                            </div>
                        </div>
                    </div>

                    {/* Additional Info */}
                    <div className="mb-4 flex items-center justify-between text-sm">
                        <div className="flex items-center gap-1 text-gray-400">
                            <Users className="h-4 w-4" />
                            {advisor._count.subscriptions} subscribers
                        </div>
                        <div className={`flex items-center gap-1 ${risk.color}`}>
                            <Shield className="h-4 w-4" />
                            {risk.level} Risk
                        </div>
                    </div>

                    {/* Action Button */}
                    <Link href={`/advisor/profile/${advisor.id}`} className="block">
                        <Button className="w-full" variant="outline">
                            View Profile
                        </Button>
                    </Link>
                </CardContent>
            </Card>
        </motion.div>
    );
}
