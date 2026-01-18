"use client";

import { useState, useEffect, useMemo } from "react";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
    Briefcase,
    TrendingUp,
    Clock,
    ArrowUpRight,
    ArrowDownRight,
    Bell,
    Copy,
    XCircle,
    X,
    CheckCircle,
    LayoutDashboard,
    PieChart as PieChartIcon,
    Activity,
    Newspaper,
    Calendar as CalendarIcon,
    Zap,
    ChevronRight,
    Compass,
    ShieldAlert,
    Target
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { trpc } from "@/lib/trpc";
import { timeAgo, getStatusColor } from "@/lib/utils";
import Link from "next/link";
import {
    Area,
    AreaChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
    CartesianGrid,
    Bar,
    ComposedChart,
    Line
} from "recharts";

// --- Mock Data & Helpers ---

const PORTFOLIO_TIMEFRAMES = [
    { label: "1D", value: "1D" },
    { label: "1W", value: "1W" },
    { label: "1M", value: "1M" },
    { label: "1Y", value: "1Y" },
];

const generatePerformanceData = (currentVal: number) => {
    return Array.from({ length: 20 }, (_, i) => ({
        time: i,
        value: currentVal * (0.95 + Math.random() * 0.1),
        signals: Math.floor(Math.random() * 5)
    }));
};

const SECTORS = [
    { name: "Banking", weight: 35, color: "bg-emerald-500" },
    { name: "IT", weight: 25, color: "bg-blue-500" },
    { name: "Energy", weight: 15, color: "bg-amber-500" },
    { name: "Auto", weight: 15, color: "bg-violet-500" },
    { name: "Pharma", weight: 10, color: "bg-rose-500" },
];

const NewsItem = ({ title, source, time }: { title: string, source: string, time: string }) => (
    <div className="group cursor-pointer py-2">
        <p className="text-xs font-medium text-gray-200 group-hover:text-violet-400 transition-colors line-clamp-2">{title}</p>
        <div className="flex items-center gap-2 mt-1">
            <span className="text-[10px] bg-gray-800 text-gray-500 px-1 rounded uppercase font-bold">{source}</span>
            <span className="text-[10px] text-gray-600 font-medium">{time}</span>
        </div>
    </div>
);

export default function InvestorPortfolioPage() {
    const { data: session } = useSession();
    const [selectedTrade, setSelectedTrade] = useState<any>(null);
    const [tradeToClose, setTradeToClose] = useState<any>(null);
    const [estimatedPl, setEstimatedPl] = useState<number>(0);
    const [currentPrice, setCurrentPrice] = useState<number>(0);
    const [chartTimeframe, setChartTimeframe] = useState("1D");

    const { data: subscriptions, isLoading: loadingSubs } = trpc.subscription.getMySubscriptions.useQuery({});
    const { data: signalsFeed, isLoading: loadingSignals, error: signalsError } = trpc.trade.getSignalsFeed.useQuery({ limit: 50 });
    const { data: copiedTrades, isLoading: loadingCopied, error: copiedError } = trpc.trade.getMyCopiedTrades.useQuery({});

    const performanceData = useMemo(() => generatePerformanceData(25000), [chartTimeframe]);

    const activeSubscriptions = subscriptions?.filter((s) => s.status === "ACTIVE") ?? [];
    const activeCopiedTrades = copiedTrades?.filter((t) => t.status === "OPEN") ?? [];
    const closedCopiedTrades = copiedTrades?.filter((t) => t.status === "CLOSED" || t.status === "HIT_TARGET" || t.status === "HIT_SL" || t.status === "EXPIRED") ?? [];

    const totalPL = useMemo(() => {
        return copiedTrades?.reduce((acc, t) => acc + Number(t.closedPl ?? 0), 0) ?? 0;
    }, [copiedTrades]);

    const copyMutation = trpc.trade.copy.useMutation({
        onSuccess: () => {
            toast.success("Trade copied successfully!");
            setSelectedTrade(null);
        },
        onError: (error) => {
            toast.error(error.message || "Failed to copy trade");
        },
    });

    const unsubscribeMutation = trpc.subscription.unsubscribe.useMutation({
        onSuccess: () => {
            toast.success("Unsubscribed successfully");
        },
        onError: (error) => {
            toast.error(error.message || "Failed to unsubscribe");
        },
    });

    const utils = trpc.useUtils();
    const closeTradeMutation = trpc.trade.closeTrade.useMutation({
        onSuccess: (data) => {
            const plValue = Number(data.closedPl ?? 0);
            const plSign = plValue >= 0 ? "+" : "";
            toast.success(`Trade closed. P/L: ${plSign}₹${plValue.toFixed(2)}`);
            setTradeToClose(null);
            utils.trade.getMyCopiedTrades.invalidate();
        },
        onError: (error) => {
            toast.error(error.message || "Failed to close trade");
        },
    });

    const handleOpenCloseDialog = (trade: any) => {
        const entryPrice = Number(trade.entryPrice);
        const quantity = trade.quantity ?? 1;
        const mockCurrentPrice = entryPrice * (1 + (Math.random() - 0.5) * 0.04);
        const estPl = trade.direction === "BUY"
            ? (mockCurrentPrice - entryPrice) * quantity
            : (entryPrice - mockCurrentPrice) * quantity;

        setCurrentPrice(mockCurrentPrice);
        setEstimatedPl(estPl);
        setTradeToClose(trade);
    };

    const handleCloseTrade = () => {
        if (tradeToClose) {
            closeTradeMutation.mutate({
                tradeId: tradeToClose.id,
                closePrice: currentPrice
            });
        }
    };

    const handleCopyTrade = (tradeId: string) => {
        copyMutation.mutate({ tradeId });
    };

    return (
        <div className="min-h-screen bg-[#030712] text-gray-100 pb-12">
            {/* Premium Header */}
            <div className="relative border-b border-gray-800/50 bg-[#030712]/50 backdrop-blur-xl overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-violet-500/10 via-transparent to-emerald-500/10 opacity-30" />
                <div className="container mx-auto px-4 py-8 relative z-10">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                        >
                            <h1 className="flex items-center gap-3 text-4xl font-black tracking-tight">
                                <span className="bg-violet-600 p-2 rounded-xl shadow-lg shadow-violet-600/20">
                                    <Briefcase className="h-8 w-8 text-white" />
                                </span>
                                My Portfolio
                            </h1>
                            <p className="mt-2 text-gray-400 font-medium max-w-lg">
                                Real-time intelligence and execution for your copied institutional strategies
                            </p>
                        </motion.div>

                        <div className="flex gap-4">
                            <Card className="bg-white/5 border-white/10 backdrop-blur-md px-4 py-2">
                                <div className="text-[10px] uppercase font-black text-gray-500 tracking-widest mb-1">Total P/L</div>
                                <div className={`text-xl font-black tabular-nums ${totalPL >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                                    {totalPL >= 0 ? "+" : ""}₹{Math.abs(totalPL).toLocaleString('en-IN')}
                                </div>
                            </Card>
                            <Card className="bg-white/5 border-white/10 backdrop-blur-md px-4 py-2">
                                <div className="text-[10px] uppercase font-black text-gray-500 tracking-widest mb-1">Active Signals</div>
                                <div className="text-xl font-black text-white tabular-nums">
                                    {signalsFeed?.filter(t => t.status === "OPEN").length || 0}
                                </div>
                            </Card>
                        </div>
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-4 py-8">
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                    {/* Main Content Area */}
                    <div className="lg:col-span-3 space-y-8">
                        {/* Portfolio Pulse Dashboard */}
                        <Card className="glass-card bg-gray-900/40 border-gray-800 overflow-hidden">
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <div>
                                    <CardTitle className="text-lg font-black flex items-center gap-2">
                                        <Activity className="h-5 w-5 text-violet-400" />
                                        Portfolio Pulse
                                    </CardTitle>
                                    <p className="text-xs text-gray-500 mt-1 uppercase tracking-tighter">Live Performance Trend</p>
                                </div>
                                <div className="flex bg-gray-950 p-1 rounded-lg border border-gray-800">
                                    {PORTFOLIO_TIMEFRAMES.map((tf) => (
                                        <button
                                            key={tf.value}
                                            onClick={() => setChartTimeframe(tf.value)}
                                            className={`px-3 py-1 text-[10px] font-black uppercase rounded-md transition-all ${chartTimeframe === tf.value ? 'bg-violet-600 text-white shadow-lg shadow-violet-600/20' : 'text-gray-500 hover:text-gray-400'}`}
                                        >
                                            {tf.label}
                                        </button>
                                    ))}
                                </div>
                            </CardHeader>
                            <CardContent className="p-0">
                                <div className="p-6 grid grid-cols-2 md:grid-cols-4 gap-4 border-b border-gray-800/50 bg-gray-900/20">
                                    <div>
                                        <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">AUM Value</p>
                                        <p className="text-xl font-black text-white">₹2,48,500.00</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">24h Change</p>
                                        <p className="text-xl font-black text-emerald-400">+1.25%</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Success Rate</p>
                                        <p className="text-xl font-black text-violet-400">74%</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Risk Index</p>
                                        <p className="text-xl font-black text-amber-500">Medium</p>
                                    </div>
                                </div>
                                <div className="h-[250px] w-full pt-4">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={performanceData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                            <defs>
                                                <linearGradient id="performanceGrad" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                                                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                                            <XAxis dataKey="time" hide />
                                            <YAxis domain={['auto', 'auto']} hide />
                                            <Tooltip
                                                contentStyle={{ backgroundColor: '#030712', border: '1px solid #1f2937', borderRadius: '8px' }}
                                                itemStyle={{ color: '#8b5cf6', fontWeight: 'bold' }}
                                            />
                                            <Area
                                                type="monotone"
                                                dataKey="value"
                                                stroke="#8b5cf6"
                                                strokeWidth={3}
                                                fillOpacity={1}
                                                fill="url(#performanceGrad)"
                                            />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </div>
                            </CardContent>
                        </Card>

                        <Tabs defaultValue="signals" className="space-y-6">
                            <TabsList className="bg-gray-900/50 p-1 border border-gray-800 rounded-xl overflow-hidden">
                                <TabsTrigger value="signals" className="text-[10px] font-black uppercase tracking-widest px-6 data-[state=active]:bg-violet-600">Signals Feed</TabsTrigger>
                                <TabsTrigger value="copied" className="text-[10px] font-black uppercase tracking-widest px-6 data-[state=active]:bg-violet-600">Copied Trades</TabsTrigger>
                                <TabsTrigger value="subscriptions" className="text-[10px] font-black uppercase tracking-widest px-6 data-[state=active]:bg-violet-600">Subscriptions</TabsTrigger>
                            </TabsList>

                            {/* Signals Feed Content */}
                            <TabsContent value="signals" className="space-y-4">
                                {loadingSignals ? (
                                    Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-xl bg-gray-900" />)
                                ) : signalsFeed?.map((trade) => (
                                    <motion.div
                                        key={trade.id}
                                        initial={{ opacity: 0, scale: 0.98 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                    >
                                        <Card className="glass-card hover:bg-white/5 transition-all group overflow-hidden">
                                            <div className={`absolute left-0 top-0 bottom-0 w-1 ${trade.direction === "BUY" ? "bg-emerald-500" : "bg-rose-500"}`} />
                                            <CardContent className="p-4 sm:p-6">
                                                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                                    <div className="flex items-center gap-4">
                                                        <Avatar className="h-12 w-12 rounded-xl border-2 border-gray-800">
                                                            <AvatarImage src={trade.advisor.profilePic ?? undefined} />
                                                            <AvatarFallback className="bg-violet-600 text-white font-black">{trade.advisor.user.name?.[0]}</AvatarFallback>
                                                        </Avatar>
                                                        <div>
                                                            <div className="flex items-center gap-2 mb-0.5">
                                                                <span className="text-xl font-black text-white">{trade.symbol}</span>
                                                                <Badge className={`text-[9px] font-black uppercase tracking-tighter ${trade.direction === "BUY" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : "bg-rose-500/10 text-rose-400 border-rose-500/20"}`}>
                                                                    {trade.direction}
                                                                </Badge>
                                                            </div>
                                                            <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">by {trade.advisor.user.name} · {timeAgo(new Date(trade.timestamp))}</p>
                                                        </div>
                                                    </div>
                                                    <div className="grid grid-cols-3 gap-6 text-center w-full sm:w-auto">
                                                        <div>
                                                            <p className="text-[8px] font-black text-gray-600 uppercase tracking-widest">Entry</p>
                                                            <p className="text-sm font-black text-white">₹{Number(trade.entryPrice).toFixed(1)}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-[8px] font-black text-emerald-600 uppercase tracking-widest">Target</p>
                                                            <p className="text-sm font-black text-emerald-400">₹{Number(trade.targetPrice).toFixed(1)}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-[8px] font-black text-rose-600 uppercase tracking-widest">Stop Loss</p>
                                                            <p className="text-sm font-black text-rose-400">₹{Number(trade.stopLoss).toFixed(1)}</p>
                                                        </div>
                                                    </div>
                                                    {trade.status === "OPEN" && (
                                                        <Button
                                                            size="sm"
                                                            className="w-full sm:w-auto bg-violet-600 hover:bg-violet-700 rounded-xl font-black text-[10px] uppercase h-10 px-6 shadow-lg shadow-violet-600/20"
                                                            onClick={() => handleCopyTrade(trade.id)}
                                                        >
                                                            <Zap className="h-3 w-3 mr-2" />
                                                            Mirror Strategy
                                                        </Button>
                                                    )}
                                                </div>
                                            </CardContent>
                                        </Card>
                                    </motion.div>
                                ))}
                            </TabsContent>

                            {/* Copied Trades Content */}
                            <TabsContent value="copied" className="space-y-6">
                                {activeCopiedTrades.length > 0 && (
                                    <div className="space-y-4">
                                        <h3 className="text-[10px] font-black text-emerald-400 uppercase tracking-[0.2em] flex items-center gap-2">
                                            <Activity className="h-3 w-3" /> Live Positions
                                        </h3>
                                        {activeCopiedTrades.map((trade) => (
                                            <Card key={trade.id} className="bg-emerald-500/5 border-emerald-500/20 overflow-hidden relative">
                                                <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-emerald-500/10 to-transparent pointer-events-none" />
                                                <CardContent className="p-6">
                                                    <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
                                                        <div className="flex items-center gap-4">
                                                            <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center border border-emerald-500/30">
                                                                <TrendingUp className="h-6 w-6 text-emerald-400" />
                                                            </div>
                                                            <div>
                                                                <h4 className="text-lg font-black text-white">{trade.symbol}</h4>
                                                                <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Active Mirror Strategy</p>
                                                            </div>
                                                        </div>
                                                        <div className="flex gap-8">
                                                            <div className="text-center">
                                                                <p className="text-[8px] font-black text-gray-600 uppercase mb-1">Mirror P/L</p>
                                                                <p className="text-xl font-black text-emerald-400 leading-none">₹---</p>
                                                            </div>
                                                        </div>
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            className="rounded-xl border-rose-500/50 text-rose-400 hover:bg-rose-500/10 h-10 px-6 font-black text-[10px] uppercase"
                                                            onClick={() => handleOpenCloseDialog(trade)}
                                                        >
                                                            Exit Position
                                                        </Button>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        ))}
                                    </div>
                                )}

                                {closedCopiedTrades.length > 0 && (
                                    <div className="space-y-4">
                                        <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em]">Execution History</h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {closedCopiedTrades.map((trade) => (
                                                <Card key={trade.id} className="glass-card bg-gray-950/40 border-gray-800 p-4">
                                                    <div className="flex justify-between items-start mb-4">
                                                        <div>
                                                            <h5 className="font-black text-white">{trade.symbol}</h5>
                                                            <p className="text-[9px] text-gray-500 font-bold tracking-widest uppercase">{trade.status.replace("_", " ")}</p>
                                                        </div>
                                                        <div className={`text-right ${Number(trade.closedPl ?? trade.outcomePnl) >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                                                            <p className="text-[8px] font-black uppercase text-gray-600 mb-0.5">Outcome</p>
                                                            <p className="text-lg font-black">{Number(trade.closedPl ?? trade.outcomePnl) >= 0 ? "+" : ""}₹{Math.abs(Number(trade.closedPl ?? trade.outcomePnl)).toFixed(2)}</p>
                                                        </div>
                                                    </div>
                                                    <div className="text-[10px] font-bold text-gray-500 flex justify-between items-center border-t border-gray-800 pt-3">
                                                        <span>Entry: ₹{Number(trade.entryPrice).toFixed(1)}</span>
                                                        <ChevronRight className="h-3 w-3" />
                                                        <span>Exit: ₹{Number(trade.closePrice || 0).toFixed(1)}</span>
                                                    </div>
                                                </Card>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </TabsContent>

                            {/* Subscriptions Content */}
                            <TabsContent value="subscriptions">
                                <div className="grid gap-4 md:grid-cols-2">
                                    {activeSubscriptions.map((sub) => (
                                        <Card key={sub.id} className="glass-card overflow-hidden">
                                            <div className="p-6">
                                                <div className="flex items-center gap-4 mb-6">
                                                    <Avatar className="h-14 w-14 border-2 border-violet-500/30">
                                                        <AvatarImage src={sub.advisor.profilePic ?? undefined} />
                                                        <AvatarFallback className="bg-violet-600 text-white font-black text-xl">{sub.advisor.user.name?.[0]}</AvatarFallback>
                                                    </Avatar>
                                                    <div>
                                                        <h4 className="text-lg font-black text-white">{sub.advisor.user.name}</h4>
                                                        <div className="flex gap-2">
                                                            <Badge className="bg-violet-500/10 text-violet-400 text-[8px] font-black uppercase tracking-tighter border-violet-500/20">{sub.advisor.tradingStyle}</Badge>
                                                            <Badge className="bg-emerald-500/10 text-emerald-400 text-[8px] font-black uppercase tracking-tighter border-emerald-500/20">Active</Badge>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="grid grid-cols-2 gap-3">
                                                    <Link href={`/advisor/profile/${sub.advisor.id}`} className="flex-1">
                                                        <Button variant="outline" className="w-full rounded-xl border-gray-800 font-bold text-[10px] uppercase">Profile</Button>
                                                    </Link>
                                                    <Button
                                                        variant="ghost"
                                                        className="w-full text-rose-400 hover:bg-rose-500/5 font-bold text-[10px] uppercase"
                                                        onClick={() => unsubscribeMutation.mutate({ advisorId: sub.advisor.id })}
                                                    >
                                                        Unsubscribe
                                                    </Button>
                                                </div>
                                            </div>
                                        </Card>
                                    ))}
                                </div>
                            </TabsContent>
                        </Tabs>
                    </div>

                    {/* Left Sidebar - Intelligence */}
                    <div className="space-y-8">
                        {/* Sector Exposure Heatmap */}
                        <Card className="glass-card bg-gray-900/40 border-gray-800">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-black flex items-center gap-2 uppercase tracking-widest text-violet-400">
                                    <PieChartIcon className="h-4 w-4" />
                                    Risk Exposure
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    {SECTORS.map((s) => (
                                        <div key={s.name} className="space-y-1.5">
                                            <div className="flex justify-between text-[10px] font-black uppercase tracking-tighter">
                                                <span className="text-gray-400">{s.name}</span>
                                                <span className="text-white">{s.weight}%</span>
                                            </div>
                                            <div className="h-1.5 w-full bg-gray-800 rounded-full overflow-hidden">
                                                <motion.div
                                                    initial={{ width: 0 }}
                                                    animate={{ width: `${s.weight}%` }}
                                                    className={`h-full ${s.color} shadow-[0_0_10px_rgba(0,0,0,0.5)]`}
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div className="mt-8 p-4 rounded-xl bg-violet-600/10 border border-violet-500/20">
                                    <div className="flex items-center gap-2 mb-2">
                                        <ShieldAlert className="h-3 w-3 text-violet-400" />
                                        <span className="text-[10px] font-black text-violet-400 uppercase tracking-widest">System Advisory</span>
                                    </div>
                                    <p className="text-[10px] text-gray-400 font-bold leading-relaxed">
                                        Exposure to <span className="text-emerald-400">Banking</span> is high. Consider diversifying into defensive sectors like <span className="text-rose-400">Pharma</span> to minimize volatility.
                                    </p>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Market Context Sidebar */}
                        <Card className="glass-card bg-gray-900/40 border-gray-800">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-black flex items-center gap-2 uppercase tracking-widest text-emerald-400">
                                    <Newspaper className="h-4 w-4" />
                                    Portfolio Intelligence
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="space-y-1">
                                    <NewsItem title="Reliance sets new green energy targets for 2030" source="LIVE" time="15m ago" />
                                    <NewsItem title="TCS reports record deal pipeline in Q3" source="PROFF" time="45m ago" />
                                    <NewsItem title="HDFC Bank merger synergies starting to reflect" source="BULL" time="1h ago" />
                                </div>

                                <div className="pt-6 border-t border-gray-800">
                                    <h5 className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                                        <CalendarIcon className="h-3 w-3" /> Event Calendar
                                    </h5>
                                    <div className="space-y-4">
                                        {[
                                            { name: "RELIANCE", event: "Q3 Results", date: "Jan 20" },
                                            { name: "TCS", event: "Dividend Payout", date: "Jan 22" }
                                        ].map((e) => (
                                            <div key={e.name} className="flex justify-between items-center group">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-violet-500" />
                                                    <span className="text-xs font-black text-white group-hover:text-violet-400 transition-colors">{e.name}</span>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-[9px] font-black text-gray-300 uppercase leading-none">{e.event}</p>
                                                    <p className="text-[8px] text-gray-600 font-bold tracking-tighter">{e.date}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>

            {/* Standard TRPC Logic Integration */}
            <PortfolioLogicSection
                tradeToClose={tradeToClose}
                setTradeToClose={setTradeToClose}
                estimatedPl={estimatedPl}
                currentPrice={currentPrice}
                closeTradeMutation={closeTradeMutation}
                handleCloseTrade={handleCloseTrade}
            />
        </div>
    );
}

// Logic Component to keep the main clean but preserve TRPC interactions
function PortfolioLogicSection({
    tradeToClose,
    setTradeToClose,
    estimatedPl,
    currentPrice,
    closeTradeMutation,
    handleCloseTrade
}: any) {
    if (!tradeToClose) return null;

    return (
        <Dialog open={!!tradeToClose} onOpenChange={() => setTradeToClose(null)}>
            <DialogContent className="bg-gray-950 border-gray-800 text-white max-w-sm rounded-2xl">
                <DialogHeader>
                    <div className="w-12 h-12 rounded-2xl bg-rose-500/10 flex items-center justify-center mb-4 mx-auto">
                        <ShieldAlert className="h-6 w-6 text-rose-500" />
                    </div>
                    <DialogTitle className="text-center text-xl font-black">Exit Strategy</DialogTitle>
                    <DialogDescription className="text-center text-gray-500 font-medium">
                        Are you sure you want to terminate this mirror strategy and realize the current P/L?
                    </DialogDescription>
                </DialogHeader>
                <div className="mt-4 p-4 rounded-xl bg-gray-900 border border-gray-800 space-y-3">
                    <div className="flex justify-between items-center">
                        <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Current Valuation</span>
                        <span className="text-sm font-black text-white">₹{currentPrice.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-center pt-3 border-t border-gray-800">
                        <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Est. Realized P/L</span>
                        <span className={`text-lg font-black ${estimatedPl >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                            {estimatedPl >= 0 ? "+" : ""}₹{estimatedPl.toFixed(2)}
                        </span>
                    </div>
                </div>
                <div className="flex gap-3 mt-6">
                    <Button variant="ghost" className="flex-1 rounded-xl font-bold uppercase text-[10px] text-gray-400" onClick={() => setTradeToClose(null)}>Hold</Button>
                    <Button
                        variant="destructive"
                        className="flex-2 bg-rose-600 hover:bg-rose-700 rounded-xl font-black uppercase text-[10px] shadow-lg shadow-rose-600/20"
                        onClick={handleCloseTrade}
                        disabled={closeTradeMutation.isPending}
                    >
                        {closeTradeMutation.isPending ? "Executing..." : "Confirm Exit"}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
