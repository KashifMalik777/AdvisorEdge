"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { TrendingUp, Target, Shield, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCompareStore } from "@/store";
import Link from "next/link";

interface CompareDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function CompareDialog({ open, onOpenChange }: CompareDialogProps) {
    const { compareList, removeAdvisor } = useCompareStore();

    if (compareList.length === 0) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-5xl overflow-x-auto">
                <DialogHeader>
                    <DialogTitle>Compare Advisors</DialogTitle>
                </DialogHeader>

                <div className="mt-4 min-w-[600px]">
                    <div className="grid" style={{ gridTemplateColumns: `150px repeat(${compareList.length}, 1fr)` }}>
                        {/* Header Row */}
                        <div className="p-4 font-semibold text-gray-400">Advisor</div>
                        {compareList.map((advisor) => (
                            <div key={advisor.id} className="relative p-4 text-center">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="absolute right-1 top-1 h-6 w-6 rounded-full p-0 text-gray-500 hover:bg-red-500/20 hover:text-red-400"
                                    onClick={() => removeAdvisor(advisor.id)}
                                >
                                    ×
                                </Button>
                                <div className="flex flex-col items-center gap-2">
                                    <Avatar className="h-16 w-16 border-2 border-violet-500/20">
                                        <AvatarImage src={advisor.user.image ?? undefined} />
                                        <AvatarFallback>{advisor.user.name?.[0]}</AvatarFallback>
                                    </Avatar>
                                    <div className="font-semibold">{advisor.user.name}</div>
                                    <Badge variant={advisor.tradingStyle.toLowerCase() as any}>
                                        {advisor.tradingStyle}
                                    </Badge>
                                </div>
                            </div>
                        ))}

                        {/* Trust Score */}
                        <div className="flex items-center gap-2 border-t border-gray-800 p-4 font-medium">
                            <Shield className="h-4 w-4 text-amber-400" />
                            Trust Score
                        </div>
                        {compareList.map((advisor) => (
                            <div key={advisor.id} className="border-t border-gray-800 p-4 text-center">
                                <div className="text-2xl font-bold text-amber-400">
                                    {advisor.trustScore}
                                </div>
                            </div>
                        ))}

                        {/* ROI */}
                        <div className="flex items-center gap-2 border-t border-gray-800 p-4 font-medium">
                            <TrendingUp className="h-4 w-4 text-green-400" />
                            Avg ROI
                        </div>
                        {compareList.map((advisor) => (
                            <div key={advisor.id} className="border-t border-gray-800 p-4 text-center">
                                <div className="text-xl font-bold text-green-400">
                                    +{advisor.avgROI.toFixed(1)}%
                                </div>
                            </div>
                        ))}

                        {/* Win Rate */}
                        <div className="flex items-center gap-2 border-t border-gray-800 p-4 font-medium">
                            <Target className="h-4 w-4 text-blue-400" />
                            Win Rate
                        </div>
                        {compareList.map((advisor) => (
                            <div key={advisor.id} className="border-t border-gray-800 p-4 text-center font-semibold">
                                {advisor.winRate.toFixed(0)}%
                            </div>
                        ))}

                        {/* Risk Level */}
                        <div className="flex items-center gap-2 border-t border-gray-800 p-4 font-medium">
                            <AlertTriangle className="h-4 w-4 text-red-400" />
                            Max Drawdown
                        </div>
                        {compareList.map((advisor) => (
                            <div key={advisor.id} className="border-t border-gray-800 p-4 text-center text-red-300">
                                {advisor.maxDrawdown.toFixed(1)}%
                            </div>
                        ))}

                        {/* Total Trades */}
                        <div className="border-t border-gray-800 p-4 font-medium">
                            Total Trades
                        </div>
                        {compareList.map((advisor) => (
                            <div key={advisor.id} className="border-t border-gray-800 p-4 text-center text-gray-400">
                                {advisor.totalTrades}
                            </div>
                        ))}

                        {/* Subscribers */}
                        <div className="border-t border-gray-800 p-4 font-medium">
                            Subscribers
                        </div>
                        {compareList.map((advisor) => (
                            <div key={advisor.id} className="border-t border-gray-800 p-4 text-center text-gray-400">
                                {advisor._count?.subscriptions ?? 0}
                            </div>
                        ))}

                        {/* Action */}
                        <div className="border-t border-gray-800 p-4"></div>
                        {compareList.map((advisor) => (
                            <div key={advisor.id} className="border-t border-gray-800 p-4 text-center">
                                <Link href={`/advisor/profile/${advisor.id}`}>
                                    <Button size="sm" className="w-full">View Profile</Button>
                                </Link>
                            </div>
                        ))}

                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
