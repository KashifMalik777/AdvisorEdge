"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Trophy, Medal, TrendingUp, Target, Shield, ChevronUp, ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import Link from "next/link";

type SortField = "trustScore" | "winRate" | "avgROI" | "totalTrades";

export default function LeaderboardPage() {
    const [sortBy, setSortBy] = useState<SortField>("trustScore");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

    const { data, isLoading } = trpc.advisor.getLeaderboard.useQuery({
        sortBy,
        limit: 50,
    });

    const handleSort = (field: SortField) => {
        if (sortBy === field) {
            setSortOrder(sortOrder === "desc" ? "asc" : "desc");
        } else {
            setSortBy(field);
            setSortOrder("desc");
        }
    };

    const SortIcon = ({ field }: { field: SortField }) => {
        if (sortBy !== field) return null;
        return sortOrder === "desc" ? (
            <ChevronDown className="ml-1 h-4 w-4" />
        ) : (
            <ChevronUp className="ml-1 h-4 w-4" />
        );
    };

    const getMedalColor = (rank: number) => {
        switch (rank) {
            case 1:
                return "text-amber-400";
            case 2:
                return "text-gray-300";
            case 3:
                return "text-amber-600";
            default:
                return "text-gray-500";
        }
    };

    const getRiskLevel = (drawdown: number) => {
        if (drawdown < 10) return { level: "Low", color: "text-green-400", bg: "bg-green-500/10" };
        if (drawdown < 20) return { level: "Medium", color: "text-yellow-400", bg: "bg-yellow-500/10" };
        return { level: "High", color: "text-red-400", bg: "bg-red-500/10" };
    };

    // Sort advisors
    const sortedAdvisors = data
        ? [...data].sort((a, b) => {
            const aVal = a[sortBy];
            const bVal = b[sortBy];
            return sortOrder === "desc" ? bVal - aVal : aVal - bVal;
        })
        : [];

    return (
        <div className="min-h-screen bg-gray-950">
            {/* Header */}
            <div className="border-b border-gray-800 bg-gradient-to-r from-violet-950/50 to-indigo-950/50">
                <div className="container mx-auto px-4 py-12">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-center"
                    >
                        <div className="mb-4 inline-flex items-center justify-center rounded-full bg-amber-500/10 p-4">
                            <Trophy className="h-8 w-8 text-amber-400" />
                        </div>
                        <h1 className="text-4xl font-bold">Advisor Leaderboard</h1>
                        <p className="mx-auto mt-3 max-w-2xl text-gray-400">
                            Top-performing trading advisors ranked by trust score, win rate, and ROI
                        </p>
                    </motion.div>
                </div>
            </div>

            {/* Top 3 Cards */}
            {!isLoading && sortedAdvisors.length >= 3 && (
                <div className="container mx-auto -mt-8 px-4">
                    <div className="grid gap-4 md:grid-cols-3">
                        {sortedAdvisors.slice(0, 3).map((advisor, index) => (
                            <motion.div
                                key={advisor.id}
                                initial={{ opacity: 0, y: 30 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.1 }}
                            >
                                <Card
                                    className={`glass-card relative overflow-hidden ${index === 0
                                            ? "border-amber-500/30 bg-gradient-to-b from-amber-500/5 to-transparent"
                                            : index === 1
                                                ? "border-gray-400/30"
                                                : "border-amber-700/30"
                                        }`}
                                >
                                    <div className="absolute right-4 top-4">
                                        <Medal className={`h-8 w-8 ${getMedalColor(index + 1)}`} />
                                    </div>
                                    <CardContent className="p-6 text-center">
                                        <Avatar className="mx-auto mb-4 h-16 w-16 border-2 border-violet-500/30">
                                            <AvatarImage src={advisor.profilePic ?? undefined} />
                                            <AvatarFallback>
                                                {advisor.user.name?.[0]?.toUpperCase() ?? "A"}
                                            </AvatarFallback>
                                        </Avatar>
                                        <h3 className="text-lg font-semibold">{advisor.user.name}</h3>
                                        <Badge variant={advisor.tradingStyle.toLowerCase() as any} className="mt-2">
                                            {advisor.tradingStyle}
                                        </Badge>
                                        <div className="mt-4 flex items-center justify-center gap-1">
                                            <span className="text-3xl font-bold text-white">
                                                {advisor.trustScore.toFixed(1)}
                                            </span>
                                            <span className="text-gray-400">/10</span>
                                        </div>
                                        <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                                            <div className="rounded-lg bg-gray-800/50 p-2">
                                                <div className="text-gray-400">Win Rate</div>
                                                <div className="font-semibold text-green-400">
                                                    {advisor.winRate.toFixed(1)}%
                                                </div>
                                            </div>
                                            <div className="rounded-lg bg-gray-800/50 p-2">
                                                <div className="text-gray-400">ROI</div>
                                                <div className="font-semibold text-green-400">
                                                    +{advisor.avgROI.toFixed(1)}%
                                                </div>
                                            </div>
                                        </div>
                                        <Link href={`/advisor/profile/${advisor.id}`}>
                                            <Button className="mt-4 w-full" variant="outline">
                                                View Profile
                                            </Button>
                                        </Link>
                                    </CardContent>
                                </Card>
                            </motion.div>
                        ))}
                    </div>
                </div>
            )}

            {/* Full Leaderboard Table */}
            <div className="container mx-auto px-4 py-8">
                <Card className="glass-card overflow-hidden">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <TrendingUp className="h-5 w-5 text-violet-400" />
                            Full Rankings
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        {isLoading ? (
                            <div className="p-6 space-y-4">
                                {Array.from({ length: 10 }).map((_, i) => (
                                    <div key={i} className="flex items-center gap-4">
                                        <Skeleton className="h-10 w-10 rounded-full" />
                                        <div className="flex-1 space-y-2">
                                            <Skeleton className="h-4 w-32" />
                                            <Skeleton className="h-3 w-20" />
                                        </div>
                                        <Skeleton className="h-8 w-16" />
                                        <Skeleton className="h-8 w-16" />
                                        <Skeleton className="h-8 w-16" />
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow className="hover:bg-transparent">
                                        <TableHead className="w-16">Rank</TableHead>
                                        <TableHead>Advisor</TableHead>
                                        <TableHead>Style</TableHead>
                                        <TableHead
                                            className="cursor-pointer"
                                            onClick={() => handleSort("trustScore")}
                                        >
                                            <div className="flex items-center">
                                                Trust Score
                                                <SortIcon field="trustScore" />
                                            </div>
                                        </TableHead>
                                        <TableHead
                                            className="cursor-pointer"
                                            onClick={() => handleSort("winRate")}
                                        >
                                            <div className="flex items-center">
                                                Win Rate
                                                <SortIcon field="winRate" />
                                            </div>
                                        </TableHead>
                                        <TableHead
                                            className="cursor-pointer"
                                            onClick={() => handleSort("avgROI")}
                                        >
                                            <div className="flex items-center">
                                                Avg ROI
                                                <SortIcon field="avgROI" />
                                            </div>
                                        </TableHead>
                                        <TableHead
                                            className="cursor-pointer"
                                            onClick={() => handleSort("totalTrades")}
                                        >
                                            <div className="flex items-center">
                                                Trades
                                                <SortIcon field="totalTrades" />
                                            </div>
                                        </TableHead>
                                        <TableHead>Risk</TableHead>
                                        <TableHead className="w-24"></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {sortedAdvisors.map((advisor, index) => {
                                        const risk = getRiskLevel(advisor.maxDrawdown);
                                        return (
                                            <TableRow key={advisor.id}>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        {index < 3 ? (
                                                            <Medal className={`h-5 w-5 ${getMedalColor(index + 1)}`} />
                                                        ) : (
                                                            <span className="w-5 text-center text-gray-500">
                                                                {index + 1}
                                                            </span>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-3">
                                                        <Avatar className="h-8 w-8">
                                                            <AvatarImage src={advisor.profilePic ?? undefined} />
                                                            <AvatarFallback>
                                                                {advisor.user.name?.[0]?.toUpperCase() ?? "A"}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                        <span className="font-medium">{advisor.user.name}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant={advisor.tradingStyle.toLowerCase() as any}>
                                                        {advisor.tradingStyle}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell>
                                                    <span className="font-semibold">
                                                        {advisor.trustScore.toFixed(1)}
                                                    </span>
                                                    <span className="text-gray-500">/10</span>
                                                </TableCell>
                                                <TableCell className="text-green-400">
                                                    {advisor.winRate.toFixed(1)}%
                                                </TableCell>
                                                <TableCell className="text-green-400">
                                                    +{advisor.avgROI.toFixed(1)}%
                                                </TableCell>
                                                <TableCell>{advisor.totalTrades}</TableCell>
                                                <TableCell>
                                                    <span
                                                        className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs ${risk.bg} ${risk.color}`}
                                                    >
                                                        <Shield className="h-3 w-3" />
                                                        {risk.level}
                                                    </span>
                                                </TableCell>
                                                <TableCell>
                                                    <Link href={`/advisor/profile/${advisor.id}`}>
                                                        <Button variant="ghost" size="sm">
                                                            View
                                                        </Button>
                                                    </Link>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
