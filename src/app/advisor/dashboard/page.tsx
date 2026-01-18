"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
    LayoutDashboard,
    TrendingUp,
    Users,
    AlertTriangle,
    BarChart3,
    Clock,
    CheckCircle2,
    XCircle,
    Copy,
    Ban,
    ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { Sparkline } from "@/components/Sparkline";
import { toast } from "sonner";

export default function AdvisorDashboardPage() {
    const router = useRouter();
    const { data: session } = useSession();
    const utils = trpc.useUtils();

    const { data: stats } = trpc.advisor.getStats.useQuery(undefined, {
        enabled: !!session?.user?.id,
    });

    const { data: recentTrades } = trpc.trade.getMyTrades.useQuery(undefined);

    const closeTradeMutation = trpc.trade.close.useMutation({
        onSuccess: () => {
            toast.success("Trade closed successfully");
            utils.trade.getMyTrades.invalidate();
            utils.advisor.getStats.invalidate();
        },
        onError: (err: any) => toast.error(err.message),
    });

    const handleCloseTrade = (tradeId: string) => {
        if (confirm("Are you sure you want to close this trade at current market price?")) {
            closeTradeMutation.mutate({ tradeId });
        }
    };

    if (!session || session.user.role !== "ADVISOR") {
        return (
            <div className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center px-4">
                <AlertTriangle className="mb-4 h-12 w-12 text-amber-400" />
                <h2 className="text-2xl font-bold">Advisor Access Required</h2>
                <p className="mt-2 text-gray-400">Only verified advisors can access this dashboard.</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen pb-12">
            <div className="border-b border-gray-800 bg-gray-950/50">
                <div className="container mx-auto px-4 py-8">
                    <div className="flex items-center justify-between">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                        >
                            <h1 className="text-3xl font-bold">Advisor Dashboard</h1>
                            <p className="mt-2 text-gray-400">
                                Create trades and manage your signals
                            </p>
                        </motion.div>
                        <Button onClick={() => router.push("/advisor/publish-trade")} className="gap-2">
                            <TrendingUp className="h-4 w-4" />
                            Publish Trade
                        </Button>
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-4 py-8">
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                    <Card className="glass-card">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Signals</CardTitle>
                            <TrendingUp className="h-4 w-4 text-gray-400" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats?.totalTrades ?? 0}</div>
                        </CardContent>
                    </Card>
                    <Card className="glass-card">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Win Rate</CardTitle>
                            <BarChart3 className="h-4 w-4 text-gray-400" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-green-400">
                                {stats?.winRate ? `${stats.winRate.toFixed(1)}%` : "0%"}
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="glass-card">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Subscribers</CardTitle>
                            <Users className="h-4 w-4 text-gray-400" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats?.subscribers ?? 0}</div>
                        </CardContent>
                    </Card>
                    <Card className="glass-card">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Active Signals</CardTitle>
                            <Clock className="h-4 w-4 text-gray-400" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-blue-400">
                                {recentTrades?.filter(t => t.status === "OPEN").length ?? 0}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="mt-8">
                    <Card className="glass-card">
                        <CardHeader>
                            <CardTitle>Recent Trades</CardTitle>
                            <CardDescription>
                                Manage your active and completed trade signals
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Symbol</TableHead>
                                        <TableHead>Trend</TableHead>
                                        <TableHead>Type</TableHead>
                                        <TableHead>Entry / Target</TableHead>
                                        <TableHead>P/L</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Action</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {recentTrades?.map((trade) => (
                                        <TableRow key={trade.id}>
                                            <TableCell className="font-medium">
                                                <div className="flex flex-col gap-1">
                                                    <span>{trade.symbol}</span>
                                                    <span className="text-xs text-gray-500">{new Date(trade.timestamp).toLocaleDateString()}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="w-[100px]">
                                                    <Sparkline
                                                        symbol={trade.symbol}
                                                        width={100}
                                                        height={30}
                                                        color={trade.status === 'HIT_TARGET' || (trade.outcomePnl && Number(trade.outcomePnl) > 0) ? '#10b981' : '#ef4444'}
                                                    />
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant="outline"
                                                    className={
                                                        trade.direction === "BUY"
                                                            ? "bg-green-500/10 text-green-400 border-green-500/20"
                                                            : "bg-red-500/10 text-red-400 border-red-500/20"
                                                    }
                                                >
                                                    {trade.direction}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex flex-col text-sm">
                                                    <span className="text-gray-400">E: {Number(trade.entryPrice).toFixed(2)}</span>
                                                    <span className="text-gray-400">T: {Number(trade.targetPrice).toFixed(2)}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                {trade.outcomePnl ? (
                                                    <span className={Number(trade.outcomePnl) >= 0 ? "text-green-400 font-bold" : "text-red-400 font-bold"}>
                                                        {Number(trade.outcomePnl).toFixed(2)}
                                                    </span>
                                                ) : (
                                                    <span className="text-gray-500">-</span>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant={
                                                        trade.status === "OPEN"
                                                            ? "default"
                                                            : trade.status === "HIT_TARGET"
                                                                ? "secondary" // secondary usually green-ish in this theme maybe? checking theme logic, usually gray but lets rely on text
                                                                : "destructive"
                                                    }
                                                    className={
                                                        trade.status === "OPEN" ? "bg-blue-500/10 text-blue-400" :
                                                            trade.status === "HIT_TARGET" ? "bg-green-500/10 text-green-400" :
                                                                trade.status === "CLOSED" ? "bg-gray-500/10 text-gray-400" :
                                                                    "bg-red-500/10 text-red-400"
                                                    }
                                                >
                                                    {trade.status.replace("_", " ")}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {trade.status === "OPEN" && (
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
                                                        onClick={() => handleCloseTrade(trade.id)}
                                                        disabled={closeTradeMutation.isPending}
                                                    >
                                                        <Ban className="h-4 w-4 mr-1" />
                                                        Close
                                                    </Button>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {recentTrades?.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                                                No trades published yet
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
