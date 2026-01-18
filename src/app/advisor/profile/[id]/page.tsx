"use client";

import { use } from "react";
import { motion } from "framer-motion";
import {
    Star,
    TrendingUp,
    Target,
    Shield,
    Clock,
    Users,
    BarChart3,
    ArrowUpRight,
    ArrowDownRight,
    Calendar,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { trpc } from "@/lib/trpc";
import { formatCurrency, timeAgo, getStatusColor } from "@/lib/utils";
import Link from "next/link";
import { useSession } from "next-auth/react";

interface PageProps {
    params: Promise<{ id: string }>;
}

export default function AdvisorProfilePage({ params }: PageProps) {
    const { id } = use(params);
    const { data: session } = useSession();

    const { data: advisor, isLoading } = trpc.advisor.getById.useQuery({ id });
    const { data: subscriptionStatus } = trpc.subscription.checkStatus.useQuery(
        { advisorId: id },
        { enabled: !!session }
    );

    const subscribeMutation = trpc.subscription.subscribe.useMutation();

    const getRiskLevel = (drawdown: number) => {
        if (drawdown < 10) return { level: "Low", color: "text-green-400", bg: "bg-green-500/10" };
        if (drawdown < 20) return { level: "Medium", color: "text-yellow-400", bg: "bg-yellow-500/10" };
        return { level: "High", color: "text-red-400", bg: "bg-red-500/10" };
    };

    if (isLoading) {
        return (
            <div className="container mx-auto px-4 py-8">
                <div className="grid gap-8 lg:grid-cols-3">
                    <div className="lg:col-span-1">
                        <Card className="glass-card">
                            <CardContent className="p-6">
                                <div className="text-center">
                                    <Skeleton className="mx-auto h-24 w-24 rounded-full" />
                                    <Skeleton className="mx-auto mt-4 h-6 w-32" />
                                    <Skeleton className="mx-auto mt-2 h-4 w-20" />
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                    <div className="lg:col-span-2 space-y-6">
                        <Skeleton className="h-40 w-full rounded-xl" />
                        <Skeleton className="h-96 w-full rounded-xl" />
                    </div>
                </div>
            </div>
        );
    }

    if (!advisor) {
        return (
            <div className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center px-4">
                <h2 className="text-2xl font-bold">Advisor Not Found</h2>
                <p className="mt-2 text-gray-400">The advisor you&apos;re looking for doesn&apos;t exist.</p>
                <Link href="/investor/marketplace">
                    <Button className="mt-4">Browse Advisors</Button>
                </Link>
            </div>
        );
    }

    const risk = getRiskLevel(advisor.maxDrawdown);

    return (
        <div className="min-h-screen pb-12">
            {/* Header Background */}
            <div className="h-32 bg-gradient-to-r from-violet-950/50 to-indigo-950/50" />

            <div className="container mx-auto px-4">
                <div className="grid gap-8 lg:grid-cols-3">
                    {/* Profile Card */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="lg:col-span-1"
                    >
                        <Card className="glass-card -mt-16 sticky top-20">
                            <CardContent className="p-6">
                                <div className="text-center">
                                    <Avatar className="mx-auto h-24 w-24 border-4 border-gray-800">
                                        <AvatarImage src={advisor.profilePic ?? advisor.user.image ?? undefined} />
                                        <AvatarFallback className="text-2xl">
                                            {advisor.user.name?.[0]?.toUpperCase() ?? "A"}
                                        </AvatarFallback>
                                    </Avatar>
                                    <h1 className="mt-4 text-2xl font-bold">{advisor.user.name}</h1>
                                    <Badge
                                        variant={advisor.tradingStyle.toLowerCase() as any}
                                        className="mt-2"
                                    >
                                        {advisor.tradingStyle} Trader
                                    </Badge>

                                    {/* Verified Badge */}
                                    {advisor.user.isVerified && (
                                        <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-green-500/10 px-3 py-1 text-sm text-green-400">
                                            <Shield className="h-4 w-4" />
                                            SEBI Verified
                                        </div>
                                    )}
                                </div>

                                {/* Trust Score */}
                                <div className="mt-6">
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="text-gray-400">Trust Score</span>
                                        <span className="flex items-center gap-1 font-bold text-white">
                                            <Star className="h-4 w-4 text-amber-400" />
                                            {advisor.trustScore.toFixed(1)}/10
                                        </span>
                                    </div>
                                    <Progress value={advisor.trustScore * 10} className="mt-2 h-2" />
                                </div>

                                {/* Stats */}
                                <div className="mt-6 grid grid-cols-2 gap-3">
                                    <div className="rounded-lg bg-gray-800/50 p-3 text-center">
                                        <Target className="mx-auto h-5 w-5 text-green-400" />
                                        <div className="mt-1 text-xl font-bold">{advisor.winRate.toFixed(1)}%</div>
                                        <div className="text-xs text-gray-400">Win Rate</div>
                                    </div>
                                    <div className="rounded-lg bg-gray-800/50 p-3 text-center">
                                        <TrendingUp className="mx-auto h-5 w-5 text-green-400" />
                                        <div className="mt-1 text-xl font-bold">+{advisor.avgROI.toFixed(1)}%</div>
                                        <div className="text-xs text-gray-400">Avg ROI</div>
                                    </div>
                                    <div className="rounded-lg bg-gray-800/50 p-3 text-center">
                                        <BarChart3 className="mx-auto h-5 w-5 text-violet-400" />
                                        <div className="mt-1 text-xl font-bold">{advisor.totalTrades}</div>
                                        <div className="text-xs text-gray-400">Total Trades</div>
                                    </div>
                                    <div className={`rounded-lg ${risk.bg} p-3 text-center`}>
                                        <Shield className={`mx-auto h-5 w-5 ${risk.color}`} />
                                        <div className="mt-1 text-xl font-bold">{risk.level}</div>
                                        <div className="text-xs text-gray-400">Risk Level</div>
                                    </div>
                                </div>

                                {/* Subscribers */}
                                <div className="mt-6 flex items-center justify-center gap-2 text-gray-400">
                                    <Users className="h-4 w-4" />
                                    <span>{advisor._count.subscriptions} subscribers</span>
                                </div>

                                <Separator className="my-6" />

                                {/* Action Buttons */}
                                {session?.user?.role === "INVESTOR" && (
                                    subscriptionStatus?.isSubscribed ? (
                                        <Button variant="success" className="w-full" disabled>
                                            ✓ Subscribed
                                        </Button>
                                    ) : (
                                        <Link href={`/investor/subscribe/${advisor.id}`} className="block">
                                            <Button className="w-full">Subscribe Now</Button>
                                        </Link>
                                    )
                                )}

                                {/* Bio */}
                                {advisor.bio && (
                                    <div className="mt-6">
                                        <h3 className="text-sm font-medium text-gray-400">About</h3>
                                        <p className="mt-2 text-sm text-gray-300">{advisor.bio}</p>
                                    </div>
                                )}

                                {/* Member Since */}
                                <div className="mt-6 flex items-center gap-2 text-sm text-gray-400">
                                    <Calendar className="h-4 w-4" />
                                    Member since {new Date(advisor.user.createdAt).toLocaleDateString("en-IN", {
                                        month: "long",
                                        year: "numeric",
                                    })}
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>

                    {/* Main Content */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="lg:col-span-2 space-y-6"
                    >
                        {/* Performance Metrics */}
                        {advisor.metrics && (
                            <Card className="glass-card">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <BarChart3 className="h-5 w-5 text-violet-400" />
                                        Performance Metrics
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="grid gap-4 md:grid-cols-3">
                                        <div className="rounded-lg border border-gray-800 p-4">
                                            <div className="text-sm text-gray-400">Accuracy</div>
                                            <div className="mt-2 text-2xl font-bold">
                                                {(advisor.metrics.accuracy * 100).toFixed(1)}%
                                            </div>
                                            <Progress value={advisor.metrics.accuracy * 100} className="mt-2 h-1" />
                                        </div>
                                        <div className="rounded-lg border border-gray-800 p-4">
                                            <div className="text-sm text-gray-400">Avg Return</div>
                                            <div className="mt-2 text-2xl font-bold text-green-400">
                                                +{advisor.metrics.roi.toFixed(2)}%
                                            </div>
                                        </div>
                                        <div className="rounded-lg border border-gray-800 p-4">
                                            <div className="text-sm text-gray-400">Risk Factor</div>
                                            <div className="mt-2 text-2xl font-bold">
                                                {(advisor.metrics.risk * 100).toFixed(0)}%
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* Recent Trades */}
                        <Card className="glass-card">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Clock className="h-5 w-5 text-violet-400" />
                                    Recent Trades
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-0">
                                <Table>
                                    <TableHeader>
                                        <TableRow className="hover:bg-transparent">
                                            <TableHead>Symbol</TableHead>
                                            <TableHead>Direction</TableHead>
                                            <TableHead>Entry</TableHead>
                                            <TableHead>Target</TableHead>
                                            <TableHead>Stop Loss</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead>Time</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {advisor.trades.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={7} className="text-center text-gray-400">
                                                    No trades published yet
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            advisor.trades.map((trade) => (
                                                <TableRow key={trade.id}>
                                                    <TableCell className="font-medium">{trade.symbol}</TableCell>
                                                    <TableCell>
                                                        <Badge
                                                            variant={trade.direction === "BUY" ? "success" : "destructive"}
                                                            className="gap-1"
                                                        >
                                                            {trade.direction === "BUY" ? (
                                                                <ArrowUpRight className="h-3 w-3" />
                                                            ) : (
                                                                <ArrowDownRight className="h-3 w-3" />
                                                            )}
                                                            {trade.direction}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>₹{Number(trade.entryPrice).toFixed(2)}</TableCell>
                                                    <TableCell className="text-green-400">
                                                        ₹{Number(trade.targetPrice).toFixed(2)}
                                                    </TableCell>
                                                    <TableCell className="text-red-400">
                                                        ₹{Number(trade.stopLoss).toFixed(2)}
                                                    </TableCell>
                                                    <TableCell>
                                                        <span className={`inline-flex rounded-full px-2 py-1 text-xs ${getStatusColor(trade.status)}`}>
                                                            {trade.status.replace("_", " ")}
                                                        </span>
                                                    </TableCell>
                                                    <TableCell className="text-gray-400">
                                                        {timeAgo(new Date(trade.timestamp))}
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                    </motion.div>
                </div>
            </div>
        </div>
    );
}
