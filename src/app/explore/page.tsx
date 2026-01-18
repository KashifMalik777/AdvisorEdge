"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState, useMemo } from "react";
import {
    LayoutDashboard,
    TrendingUp,
    Users,
    Trophy,
    Compass,
    PlusCircle,
    ArrowUpRight,
    ArrowDownLeft,
    ChevronRight,
    Search,
    Newspaper,
    Calendar as CalendarIcon,
    Flame,
    TrendingDown,
    Zap,
    ExternalLink,
    PieChart,
    BarChart3,
    Activity,
    Globe,
    ArrowRight,
    Calendar,
    Filter,
    Check,
    Heart,
    Bookmark,
    ArrowUpDown,
    X,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Cell,
    ComposedChart,
    Line,
    Area,
    AreaChart,
    ReferenceLine,
    BarChart
} from "recharts";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogTrigger
} from "@/components/ui/dialog";
import { trpc } from "@/lib/trpc";
import { SUPPORTED_STOCKS, generatePriceChange } from "@/lib/market";
import { toast } from "sonner";

// --- Constants & Helpers ---

const SECTORS = [
    { name: "IT", change: 2.5, weight: 15 },
    { name: "Bank", change: -1.2, weight: 25 },
    { name: "Auto", change: 1.8, weight: 10 },
    { name: "Pharma", change: 0.5, weight: 8 },
    { name: "Energy", change: 3.2, weight: 12 },
    { name: "FMCG", change: -0.8, weight: 10 },
    { name: "Metal", change: 4.5, weight: 7 },
    { name: "Media", change: -2.1, weight: 3 },
    { name: "Realty", change: 1.2, weight: 5 },
    { name: "Infra", change: 0.9, weight: 5 },
];

const CALENDAR = [
    { company: "HDFC Bank", date: "Jan 20, 2026", period: "Q3 FY26", eps: "18.50" },
    { company: "ICICI Bank", date: "Jan 22, 2026", period: "Q3 FY26", eps: "14.20" },
    { company: "Infosys", date: "Jan 25, 2026", period: "Q3 FY26", eps: "16.80" },
    { company: "Wipro", date: "Jan 28, 2026", period: "Q3 FY26", eps: "5.40" },
];

const NewsItem = ({ news, onClick }: { news: any; onClick: () => void }) => (
    <div
        className="p-4 rounded-lg bg-gray-800/30 border border-gray-700 hover:border-violet-500/50 transition-colors cursor-pointer group"
        onClick={onClick}
    >
        <h3 className="font-semibold text-white line-clamp-2 group-hover:text-violet-400 transition-colors">
            {news.title}
        </h3>
        <div className="flex items-center gap-2 mt-2 text-sm text-gray-400">
            <span className="text-xs font-bold text-violet-500/80">{news.source}</span>
            <span>•</span>
            <span className="text-xs">{news.time}</span>
        </div>
        <div className="flex flex-wrap gap-1 mt-3">
            {news.relatedStocks?.map((stock: string) => (
                <Badge key={stock} variant="secondary" className="text-[10px] bg-gray-950/50 border-gray-800 text-gray-400">
                    {stock}
                </Badge>
            ))}
        </div>
    </div>
);

const StockRow = ({ stock, color, isVolume }: { stock: any; color: string; isVolume?: boolean }) => {
    const isPositive = stock.change >= 0;
    const colorClass = isPositive ? 'text-emerald-400' : 'text-rose-400';
    const bgClass = isPositive ? 'bg-emerald-500/5' : 'bg-rose-500/5';

    return (
        <div className={`flex items-center justify-between p-4 hover:${bgClass} transition-colors group`}>
            <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center bg-${color}-500/10 border border-${color}-500/20`}>
                    <span className={`text-xs font-black text-${color}-400`}>{stock.symbol.slice(0, 2)}</span>
                </div>
                <div>
                    <p className="text-sm font-bold text-white group-hover:text-violet-400 transition-colors">{stock.symbol}</p>
                    <p className="text-[10px] text-gray-500 font-medium truncate max-w-[120px]">{stock.name}</p>
                </div>
            </div>
            <div className="text-right">
                <p className="text-sm font-black text-white">₹{stock.price.toLocaleString('en-IN')}</p>
                {isVolume ? (
                    <p className="text-[10px] font-bold text-gray-400">Vol: {stock.volume}</p>
                ) : (
                    <p className={`text-[10px] font-bold ${colorClass}`}>
                        {isPositive ? '+' : ''}{stock.change}%
                    </p>
                )}
            </div>
        </div>
    );
};

const TIMEFRAMES = [
    { label: "1m", value: "1m", points: 40 },
    { label: "5m", value: "5m", points: 40 },
    { label: "1h", value: "1h", points: 30 },
    { label: "1D", value: "1D", points: 20 },
];

const calculateSMA = (data: any[], period: number) => {
    return data.map((_, idx, arr) => {
        if (idx < period - 1) return null;
        const sum = arr.slice(idx - period + 1, idx + 1).reduce((acc, val) => acc + (val.close || val.price), 0);
        return sum / period;
    });
};

const calculateRSI = (data: any[], period: number) => {
    let gains = 0;
    let losses = 0;

    return data.map((item, idx, arr) => {
        const val = item.close || item.price;
        const prevVal = arr[idx - 1] ? (arr[idx - 1].close || arr[idx - 1].price) : val;

        if (idx === 0) return null;
        const change = val - prevVal;
        const gain = change > 0 ? change : 0;
        const loss = change < 0 ? Math.abs(change) : 0;

        if (idx < period) {
            gains += gain;
            losses += loss;
            return null;
        }

        if (idx === period) {
            const avgGain = gains / period;
            const avgLoss = losses / period;
            const rs = avgGain / (avgLoss || 1);
            return 100 - (100 / (1 + rs));
        }

        gains = (gains * (period - 1) + gain) / period;
        losses = (losses * (period - 1) + loss) / period;
        const rs = gains / (losses || 1);
        return 100 - (100 / (1 + rs));
    });
};

const generateCandleData = (basePrice: number, timeframe: string = "1m", count: number = 40) => {
    const data = [];
    let current = basePrice;
    const extra = 40;
    const totalPoints = count + extra;

    for (let i = 0; i < totalPoints; i++) {
        const volatility = current * (timeframe === "1D" ? 0.015 : 0.0015);
        const open = current + (Math.random() - 0.5) * volatility;
        const close = open + (Math.random() - 0.45) * volatility;
        const high = Math.max(open, close) + Math.random() * (volatility * 0.5);
        const low = Math.min(open, close) - Math.random() * (volatility * 0.5);

        data.push({
            time: `${Math.floor(i / 4) + 9}:${(i % 4) * 15}`,
            open,
            close,
            high,
            low,
            price: close,
            body: [Math.min(open, close), Math.max(open, close)],
            fill: close > open ? "#10b981" : "#f43f5e"
        });
        current = close;
    }

    const smas = calculateSMA(data, 20);
    const rsis = calculateRSI(data, 14);

    return data.map((item, i) => ({
        ...item,
        sma: smas[i],
        rsi: rsis[i]
    })).slice(extra);
};

const CandlestickRenderer = (props: any) => {
    const { x, y, width, height, payload } = props;
    if (x === undefined || y === undefined || height === undefined || !payload) return null;

    const { open, close, high, low } = payload;
    const isBullish = close > open;
    const color = isBullish ? "#10b981" : "#f43f5e";
    const wickX = x + width / 2;

    const bodyPriceRange = Math.abs(open - close);
    const pixelPerPriceUnit = height / (bodyPriceRange || 0.001);

    const highWickPriceLength = high - Math.max(open, close);
    const highWickPixelLength = highWickPriceLength * pixelPerPriceUnit;

    const lowWickPriceLength = Math.min(open, close) - low;
    const lowWickPixelLength = lowWickPriceLength * pixelPerPriceUnit;

    return (
        <g>
            <line x1={wickX} y1={y - highWickPixelLength} x2={wickX} y2={y} stroke={color} strokeWidth={1} />
            <line x1={wickX} y1={y + height} x2={wickX} y2={y + height + lowWickPixelLength} stroke={color} strokeWidth={1} />
            <rect x={x + width * 0.15} y={y} width={width * 0.7} height={Math.max(height, 1)} fill={color} fillOpacity={0.9} rx={1} />
        </g>
    );
};

// --- Mock Data ---

const MOCK_NEWS = [
    {
        id: "1",
        title: "Nifty hits 25K milestone amid global rally",
        source: "MoneyControl",
        time: "2h ago",
        category: "Markets",
        summary: "The Nifty 50 index crossed the historic 25,000 mark today, driven by strong buying in banking and IT stocks. Foreign institutional investors continued their buying spree for the fifth consecutive session.",
        relatedStocks: ["HDFCBANK", "ICICIBANK", "TCS"],
    },
    {
        id: "2",
        title: "Reliance announces major green energy push",
        source: "Economic Times",
        time: "4h ago",
        category: "Corporate",
        summary: "Reliance Industries announced a $10 billion investment in renewable energy projects over the next 5 years. The company aims to become carbon neutral by 2035.",
        relatedStocks: ["RELIANCE", "TATAPOWER"],
    },
    {
        id: "3",
        title: "IT sector faces headwinds from AI disruption",
        source: "Business Standard",
        time: "6h ago",
        category: "Tech",
        summary: "Indian IT companies are navigating challenges posed by AI-driven automation. Analysts suggest companies with strong AI capabilities will emerge as winners.",
        relatedStocks: ["TCS", "INFY", "WIPRO", "HCLTECH"],
    },
];

// --- Main Page ---

export default function ExplorePage() {
    const { data: session } = useSession();
    const [isMounted, setIsMounted] = useState(false);

    // UI States
    const [showHeatmap, setShowHeatmap] = useState(false);
    const [selectedNews, setSelectedNews] = useState<any>(null);
    const [activeIndex, setActiveIndex] = useState("NIFTY 50");
    const [chartType, setChartType] = useState<"candle" | "line">("candle");
    const [timeframe, setTimeframe] = useState("1m");
    const [searchQuery, setSearchQuery] = useState("");
    const [filterSector, setFilterSector] = useState("ALL");
    const [filterCap, setFilterCap] = useState<"ALL" | "LARGE" | "MID" | "SMALL">("ALL");

    // Data States
    const [candleData, setCandleData] = useState<any[]>([]);
    const [watchlist, setWatchlist] = useState<string[]>([]);
    const [allStocksData, setAllStocksData] = useState<any[]>([]);

    // Indices Mapping
    const indicesPriceMap: Record<string, number> = {
        "NIFTY 50": 24850.50,
        "SENSEX": 81250.75,
        "BANK NIFTY": 52100.00
    };

    useEffect(() => {
        setIsMounted(true);
        // Load watchlist from local storage
        const savedWatchlist = localStorage.getItem("rahub_watchlist");
        if (savedWatchlist) setWatchlist(JSON.parse(savedWatchlist));
    }, []);

    useEffect(() => {
        if (isMounted) {
            const basePrice = indicesPriceMap[activeIndex] || 20000;
            const selectedTimeframe = TIMEFRAMES.find(tf => tf.value === timeframe) || TIMEFRAMES[0];
            const data = generateCandleData(basePrice, timeframe, selectedTimeframe.points);
            setCandleData(data);

            // Generate all stocks data only on client
            const generated = SUPPORTED_STOCKS.map(s => {
                const cleanSymbol = s.symbol.split(':')[0];
                const { price, change } = generatePriceChange(s.basePrice);

                return {
                    ...s,
                    id: s.symbol,
                    ticker: cleanSymbol,
                    price: price,
                    change: change,
                    changePercent: change,
                    volume: `${(1 + Math.random() * 9).toFixed(1)}M`,
                    sector: s.name.toLowerCase().includes("bank") ? "Banking" :
                        s.name.toLowerCase().includes("tata") ? "IT" :
                            s.name.toLowerCase().includes("infosys") ? "IT" : "Energy",
                    cap: s.basePrice > 2000 ? "LARGE" : s.basePrice > 1000 ? "MID" : "SMALL"
                };
            });
            setAllStocksData(generated);
        }
    }, [activeIndex, timeframe, isMounted]);

    const toggleWatchlist = (symbol: string) => {
        const newWatchlist = watchlist.includes(symbol)
            ? watchlist.filter(s => s !== symbol)
            : [...watchlist, symbol];
        setWatchlist(newWatchlist);
        localStorage.setItem("rahub_watchlist", JSON.stringify(newWatchlist));
        toast.success(watchlist.includes(symbol) ? "Removed from watchlist" : "Added to watchlist");
    };

    // Derived Data
    const filteredStocks = useMemo(() => {
        return allStocksData.filter(stock => {
            const matchesSector = filterSector === "ALL" || stock.sector === filterSector;
            const matchesCap = filterCap === "ALL" || stock.cap === filterCap;
            const matchesSearch = stock.ticker.toLowerCase().includes(searchQuery.toLowerCase()) ||
                stock.name.toLowerCase().includes(searchQuery.toLowerCase());
            return matchesSector && matchesCap && matchesSearch;
        });
    }, [allStocksData, filterSector, filterCap, searchQuery]);

    const gainers = useMemo(() => [...allStocksData].sort((a, b) => b.change - a.change).slice(0, 5), [allStocksData]);
    const losers = useMemo(() => [...allStocksData].sort((a, b) => a.change - b.change).slice(0, 5), [allStocksData]);
    const intraday = useMemo(() => [...allStocksData].sort((a, b) => parseFloat(b.volume) - parseFloat(a.volume)).slice(0, 5), [allStocksData]);

    if (!isMounted) return null;

    return (
        <div className="min-h-screen bg-gray-950 text-white pb-12">
            {/* --- Heatmap Dialog --- */}
            <Dialog open={showHeatmap} onOpenChange={setShowHeatmap}>
                <DialogContent className="max-w-4xl bg-gray-950 border-gray-800 text-white">
                    <DialogHeader>
                        <DialogTitle className="text-2xl font-bold flex items-center gap-2">
                            <Zap className="h-6 w-6 text-violet-500" />
                            Market Sector Heatmap
                        </DialogTitle>
                        <DialogDescription className="text-gray-400">
                            Visualizing performance intensity across all major sectors
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-4">
                        {SECTORS.map((sector) => {
                            const isPositive = sector.change >= 0;
                            const intensity = Math.min(Math.abs(sector.change) * 20, 100);
                            const baseColor = isPositive ? 'rgba(16, 185, 129, ' : 'rgba(244, 63, 94, ';

                            return (
                                <motion.div
                                    key={sector.name}
                                    initial={{ scale: 0.9, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    style={{
                                        backgroundColor: `${baseColor}${0.1 + (intensity / 150)})`,
                                        borderColor: `${baseColor}${0.3})`
                                    }}
                                    className="flex flex-col items-center justify-center p-6 rounded-lg border aspect-square text-center cursor-default transition-all hover:brightness-125"
                                >
                                    <span className="text-xs font-black uppercase text-gray-200 mb-1">{sector.name}</span>
                                    <span className={`text-xl font-black ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                                        {isPositive ? '+' : ''}{sector.change}%
                                    </span>
                                </motion.div>
                            );
                        })}
                    </div>
                </DialogContent>
            </Dialog>

            {/* --- Header & Search --- */}
            <div className="border-b border-gray-800 bg-gray-950/50 backdrop-blur-md sticky top-0 z-40">
                <div className="container mx-auto px-4 py-8">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
                            <h1 className="text-3xl font-black tracking-tight text-white flex items-center gap-3">
                                <Compass className="h-8 w-8 text-violet-500" />
                                Market Explore
                            </h1>
                            <p className="text-gray-400 text-sm mt-1">Discover institutional-grade insights and market trends</p>
                        </motion.div>

                        <div className="flex items-center gap-4">
                            <div className="relative w-full md:w-96 group">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 group-focus-within:text-violet-500 transition-colors" />
                                <Input
                                    placeholder="Search stocks, sectors, or indices..."
                                    className="pl-10 bg-gray-900/50 border-gray-800 focus:border-violet-500/50 transition-all rounded-xl h-11"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                            <Button
                                variant="outline"
                                className="border-gray-800 bg-gray-900/40 hover:bg-violet-500/10 hover:border-violet-500/50 h-11 px-4 rounded-xl hidden md:flex"
                                onClick={() => setShowHeatmap(true)}
                            >
                                <Zap className="h-4 w-4 mr-2 text-violet-400" />
                                Heatmap
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-4 py-8 space-y-8">
                {/* --- Market Pulse Section --- */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <Card className="lg:col-span-2 glass-card bg-gray-900/40 border-gray-800 overflow-hidden rounded-2xl border-2">
                        <CardHeader className="flex flex-row items-center justify-between border-b border-gray-800/50 pb-4 pt-6 bg-gray-900/20">
                            <div className="flex items-center gap-6">
                                <CardTitle className="text-lg flex items-center gap-2 font-black uppercase tracking-widest text-gray-400">
                                    <Activity className="h-5 w-5 text-emerald-400" />
                                    Market Pulse
                                </CardTitle>
                                <div className="flex bg-gray-950 p-1.5 rounded-xl border border-gray-800">
                                    {["NIFTY 50", "SENSEX", "BANK NIFTY"].map((idx) => (
                                        <button
                                            key={idx}
                                            onClick={() => setActiveIndex(idx)}
                                            className={`px-4 py-1.5 rounded-lg text-[10px] font-black tracking-tighter transition-all ${activeIndex === idx
                                                ? "bg-violet-600 text-white shadow-lg shadow-violet-600/30"
                                                : "text-gray-500 hover:text-gray-300"
                                                }`}
                                        >
                                            {idx}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="text-right">
                                <p className="text-2xl font-black text-white tabular-nums">₹{indicesPriceMap[activeIndex]?.toLocaleString('en-IN')}</p>
                                <p className={`text-xs font-bold flex items-center justify-end gap-1 ${indicesPriceMap[activeIndex] > 20000 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                    <TrendingUp className="h-3 w-3" /> +1.25%
                                </p>
                            </div>
                        </CardHeader>
                        <CardContent className="p-0">
                            {/* Chart Controls */}
                            <div className="flex flex-wrap items-center justify-between gap-4 p-4 border-b border-gray-800 bg-gray-900/10">
                                <div className="flex bg-gray-950 p-1 rounded-xl border border-gray-800 shadow-inner">
                                    {TIMEFRAMES.map((tf) => (
                                        <button
                                            key={tf.value}
                                            onClick={() => setTimeframe(tf.value)}
                                            className={`px-4 py-1.5 text-[10px] font-black uppercase rounded-lg transition-all ${timeframe === tf.value ? 'bg-gray-800 text-violet-400 shadow-lg' : 'text-gray-600 hover:text-gray-400'}`}
                                        >
                                            {tf.label}
                                        </button>
                                    ))}
                                </div>

                                <div className="flex bg-gray-950 p-1 rounded-xl border border-gray-800">
                                    <button
                                        onClick={() => setChartType("candle")}
                                        className={`px-4 py-1.5 text-[10px] font-black uppercase rounded-lg transition-all ${chartType === "candle" ? 'bg-violet-600 text-white shadow-md' : 'text-gray-600 hover:text-gray-400'}`}
                                    >
                                        Candle
                                    </button>
                                    <button
                                        onClick={() => setChartType("line")}
                                        className={`px-4 py-1.5 text-[10px] font-black uppercase rounded-lg transition-all ${chartType === "line" ? 'bg-violet-600 text-white shadow-md' : 'text-gray-600 hover:text-gray-400'}`}
                                    >
                                        Line
                                    </button>
                                </div>
                            </div>

                            {/* Main Chart Container */}
                            <div className="h-[400px] w-full pt-6 px-2">
                                <ResponsiveContainer width="100%" height="100%">
                                    <ComposedChart data={candleData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                        <defs>
                                            <linearGradient id="lineGradient" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                                                <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} opacity={0.5} />
                                        <XAxis
                                            dataKey="time"
                                            stroke="#4b5563"
                                            fontSize={10}
                                            tickLine={false}
                                            axisLine={false}
                                            minTickGap={30}
                                        />
                                        <YAxis
                                            domain={['auto', 'auto']}
                                            stroke="#4b5563"
                                            fontSize={10}
                                            tickLine={false}
                                            axisLine={false}
                                            orientation="right"
                                            tickFormatter={(val) => `₹${(val / 1000).toFixed(1)}k`}
                                        />
                                        <Tooltip
                                            contentStyle={{ backgroundColor: '#030712', border: '1px solid #1f2937', borderRadius: '12px', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.5)' }}
                                            labelStyle={{ color: '#9ca3af', fontWeight: 'bold', marginBottom: '8px' }}
                                            itemStyle={{ fontSize: '12px' }}
                                        />
                                        {chartType === "candle" ? (
                                            <>
                                                <Bar dataKey="body" shape={<CandlestickRenderer />} />
                                                <Line
                                                    type="monotone"
                                                    dataKey="sma"
                                                    stroke="#f59e0b"
                                                    dot={false}
                                                    strokeWidth={2}
                                                    name="SMA (20)"
                                                    strokeDasharray="5 5"
                                                    opacity={0.8}
                                                />
                                            </>
                                        ) : (
                                            <Area
                                                type="monotone"
                                                dataKey="price"
                                                stroke="#8b5cf6"
                                                strokeWidth={3}
                                                fillOpacity={1}
                                                fill="url(#lineGradient)"
                                            />
                                        )}
                                    </ComposedChart>
                                </ResponsiveContainer>
                            </div>

                            {/* RSI Indicator */}
                            <div className="h-[120px] w-full border-t border-gray-800 bg-gray-900/20 px-4 py-3">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Relative Strength Index (14)</span>
                                    <Badge variant="outline" className="text-[10px] font-black bg-violet-500/10 text-violet-400 border-violet-500/20">
                                        {candleData[candleData.length - 1]?.rsi?.toFixed(2) || "---"}
                                    </Badge>
                                </div>
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={candleData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                                        <YAxis domain={[0, 100]} hide />
                                        <XAxis dataKey="time" hide />
                                        <Tooltip
                                            contentStyle={{ backgroundColor: '#030712', border: '1px solid #1f2937', borderRadius: '8px', fontSize: '10px' }}
                                            formatter={(val: any) => [val.toFixed(2), "RSI"]}
                                        />
                                        <ReferenceLine y={70} stroke="#f43f5e" strokeDasharray="3 3" strokeWidth={1} opacity={0.5} />
                                        <ReferenceLine y={30} stroke="#10b981" strokeDasharray="3 3" strokeWidth={1} opacity={0.5} />
                                        <Area
                                            type="monotone"
                                            dataKey="rsi"
                                            stroke="#8b5cf6"
                                            fill="#8b5cf6"
                                            fillOpacity={0.15}
                                            dot={false}
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Sidebar: News & Watchlist */}
                    <div className="space-y-6">
                        <Card className="glass-card bg-gray-900/40 border-gray-800 border-2 rounded-2xl">
                            <CardHeader className="flex flex-row items-center justify-between pb-4">
                                <CardTitle className="text-lg flex items-center gap-2 font-black text-white">
                                    <Newspaper className="h-5 w-5 text-violet-400" />
                                    Market Intelligence
                                </CardTitle>
                                <Link href="/news">
                                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-lg hover:bg-violet-500/20">
                                        <ArrowRight className="h-4 w-4 text-violet-400" />
                                    </Button>
                                </Link>
                            </CardHeader>
                            <CardContent className="space-y-4 pt-0">
                                {MOCK_NEWS.map((item) => (
                                    <NewsItem key={item.id} news={item} onClick={() => setSelectedNews(item)} />
                                ))}
                                <Button variant="outline" className="w-full border-gray-800 text-xs font-bold hover:bg-violet-500/10 hover:border-violet-500/50 rounded-xl h-10">
                                    Discover More Signals
                                </Button>
                            </CardContent>
                        </Card>

                        <Card className="glass-card bg-gray-900/40 border-gray-800 border-2 rounded-2xl overflow-hidden">
                            <CardHeader className="flex flex-row items-center justify-between pb-3 bg-gray-900/20">
                                <CardTitle className="text-lg flex items-center gap-2 font-black text-white">
                                    <Heart className="h-5 w-5 text-rose-500 fill-rose-500/20" />
                                    Active Watchlist
                                </CardTitle>
                                <Badge className="bg-gray-800 text-gray-400 font-black h-5 px-1.5">{watchlist.length}</Badge>
                            </CardHeader>
                            <CardContent className="pt-4 px-0">
                                <div className="space-y-1">
                                    {watchlist.length > 0 ? (
                                        watchlist.map((symbol) => {
                                            const stock = allStocksData.find(s => s.id === symbol);
                                            return (
                                                <div key={symbol} className="flex items-center justify-between px-4 py-3 hover:bg-white/5 transition-colors group">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-10 h-10 rounded-xl bg-violet-500/10 flex items-center justify-center border border-violet-500/20">
                                                            <span className="text-[10px] font-black text-violet-400">{stock?.ticker?.slice(0, 2) || symbol.split(':')[0].slice(0, 2)}</span>
                                                        </div>
                                                        <div>
                                                            <p className="text-xs font-black text-white tracking-tight">{stock?.ticker || symbol.split(':')[0]}</p>
                                                            <p className="text-[8px] text-gray-500 font-bold uppercase tracking-tighter">NSE Equity</p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-4">
                                                        <div className="text-right">
                                                            <p className="text-xs font-black text-white">₹{stock?.price?.toFixed(2) || "---"}</p>
                                                            <p className={`text-[9px] font-black ${stock && stock.change >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                                                {stock && stock.change >= 0 ? '+' : ''}{stock?.changePercent?.toFixed(2)}%
                                                            </p>
                                                        </div>
                                                        <button
                                                            onClick={() => toggleWatchlist(symbol)}
                                                            className="p-1.5 rounded-lg bg-rose-500/10 text-rose-500 opacity-0 group-hover:opacity-100 hover:bg-rose-500/20 transition-all"
                                                        >
                                                            <X className="h-3 w-3" />
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    ) : (
                                        <div className="text-center py-10 px-6">
                                            <Bookmark className="h-8 w-8 text-gray-800 mx-auto mb-3" />
                                            <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest">No active watches</p>
                                            <p className="text-[8px] text-gray-700 mt-2 px-4 leading-relaxed">Add stocks from the discovery engine below to track institutional performance.</p>
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>

                {/* --- Institutional Discovery Engine --- */}
                <div className="pt-12 border-t border-gray-800 space-y-8">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                        <div>
                            <Badge className="mb-2 bg-violet-600/20 text-violet-400 border-violet-600/30 font-black tracking-widest uppercase text-[10px]">Market Scanner</Badge>
                            <h2 className="text-3xl font-black text-white flex items-center gap-3">
                                <Compass className="h-8 w-8 text-violet-500" />
                                Institutional Screener
                            </h2>
                            <p className="text-gray-500 text-sm mt-1">Leverage algorithmic filters to find high-probability setups</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button variant="outline" className="border-gray-800 text-[10px] h-9 px-4 font-black rounded-xl hover:bg-gray-900" onClick={() => { setFilterSector("ALL"); setFilterCap("ALL"); setSearchQuery(""); }}>
                                <Activity className="h-3 w-3 mr-2" /> RESET ENGINE
                            </Button>
                        </div>
                    </div>

                    <Card className="glass-card bg-gray-900/30 border-gray-800 border-2 rounded-2xl p-6">
                        <div className="flex flex-wrap gap-6 items-center mb-10 border-b border-gray-800/50 pb-8">
                            <div className="space-y-2">
                                <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Sector Class</p>
                                <div className="flex bg-gray-950 p-1.5 rounded-xl border border-gray-800 shadow-inner">
                                    {["ALL", "IT", "Banking", "Auto", "Energy"].map((s) => (
                                        <button
                                            key={s}
                                            onClick={() => setFilterSector(s)}
                                            className={`px-4 py-2 text-[10px] font-black uppercase tracking-tight rounded-lg transition-all ${filterSector === s ? 'bg-violet-600 text-white shadow-lg' : 'text-gray-600 hover:text-gray-300'}`}
                                        >
                                            {s}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Market Cap</p>
                                <div className="flex bg-gray-950 p-1.5 rounded-xl border border-gray-800 shadow-inner">
                                    {["ALL", "LARGE", "MID", "SMALL"].map((c) => (
                                        <button
                                            key={c}
                                            onClick={() => setFilterCap(c as any)}
                                            className={`px-4 py-2 text-[10px] font-black uppercase tracking-tight rounded-lg transition-all ${filterCap === c ? 'bg-emerald-600 text-white shadow-lg' : 'text-gray-600 hover:text-gray-300'}`}
                                        >
                                            {c}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="flex-1 min-w-[300px] flex items-end">
                                <div className="relative w-full">
                                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-600" />
                                    <Input
                                        placeholder="Identify by Ticker or Corporate Name..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="pl-12 bg-gray-950 border-gray-800 text-sm h-12 rounded-xl border-2 focus:border-violet-600/50"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
                            <AnimatePresence mode="popLayout">
                                {filteredStocks.length > 0 ? filteredStocks.map((stock) => (
                                    <motion.div
                                        key={stock.id}
                                        layout
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.95 }}
                                        className="group relative p-5 rounded-2xl bg-gray-950/40 border-2 border-gray-800 hover:border-violet-500/40 transition-all hover:shadow-2xl hover:shadow-violet-500/5 overflow-hidden"
                                    >
                                        <div className="flex justify-between items-start mb-4">
                                            <div>
                                                <Badge className={`mb-2 text-[8px] font-black uppercase tracking-tighter ${stock.cap === 'LARGE' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : stock.cap === 'MID' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 'bg-blue-500/10 text-blue-400 border-blue-500/20'}`}>
                                                    {stock.cap} CAP
                                                </Badge>
                                                <h3 className="text-xl font-black text-white leading-tight">{stock.ticker}</h3>
                                                <p className="text-[10px] text-gray-500 font-bold truncate max-w-[140px] mt-0.5">{stock.name}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-lg font-black text-white tabular-nums">₹{stock.price.toLocaleString('en-IN')}</p>
                                                <p className={`text-[10px] font-black flex items-center justify-end gap-1 ${stock.change >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                                    {stock.change >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                                                    {Math.abs(stock.changePercent).toFixed(2)}%
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex gap-2 mt-6 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className={`flex-1 h-9 text-[10px] font-black rounded-xl border-gray-700 hover:bg-white/5 ${watchlist.includes(stock.id) ? 'border-violet-500 text-violet-400' : ''}`}
                                                onClick={() => toggleWatchlist(stock.id)}
                                            >
                                                {watchlist.includes(stock.id) ? <Check className="h-3 w-3" /> : <PlusCircle className="h-3 w-3" />}
                                            </Button>
                                            <Link href={`/trading?symbol=${stock.id}`} className="flex-[2]">
                                                <Button size="sm" className="w-full h-9 text-[10px] font-black bg-violet-600 hover:bg-violet-700 rounded-xl shadow-lg shadow-violet-600/20">
                                                    ANALYZE
                                                </Button>
                                            </Link>
                                        </div>

                                        <div className="absolute -bottom-4 -right-4 h-16 w-16 bg-gradient-to-br from-violet-600/5 to-transparent rounded-full group-hover:scale-150 transition-transform duration-700" />
                                    </motion.div>
                                )) : (
                                    <div className="col-span-full py-24 text-center">
                                        <div className="h-16 w-16 bg-gray-950 rounded-2xl flex items-center justify-center mx-auto border-2 border-gray-800 mb-4 animate-bounce">
                                            <Search className="h-8 w-8 text-gray-700" />
                                        </div>
                                        <p className="text-gray-400 font-bold text-lg uppercase tracking-widest">No matching tickers found</p>
                                        <p className="text-gray-600 text-sm mt-2">Try adjusting your institutional filters or sector criteria</p>
                                    </div>
                                )}
                            </AnimatePresence>
                        </div>
                    </Card>
                </div>

                {/* --- Performance Leaderboards --- */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pt-12">
                    {/* Top Gainers */}
                    <Card className="glass-card bg-gray-900/40 border-gray-800 border-2 rounded-2xl overflow-hidden group">
                        <div className="h-1.5 w-full bg-emerald-500/50 shadow-lg shadow-emerald-500/10" />
                        <CardHeader className="pb-4 pt-6">
                            <CardTitle className="text-lg flex items-center gap-2 text-emerald-400 font-black uppercase tracking-widest">
                                <TrendingUp className="h-5 w-5" />
                                Bullish Leaders
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="divide-y divide-gray-800/50">
                                {gainers.map((stock) => (
                                    <StockRow key={stock.symbol} stock={stock} color="emerald" />
                                ))}
                            </div>
                            <Button variant="ghost" className="w-full h-12 text-[10px] font-black text-gray-500 hover:text-emerald-400 hover:bg-emerald-500/5 rounded-none uppercase tracking-widest">
                                View Full Gainer List <ChevronRight className="ml-2 h-4 w-4" />
                            </Button>
                        </CardContent>
                    </Card>

                    {/* Top Losers */}
                    <Card className="glass-card bg-gray-900/40 border-gray-800 border-2 rounded-2xl overflow-hidden group">
                        <div className="h-1.5 w-full bg-rose-500/50 shadow-lg shadow-rose-500/10" />
                        <CardHeader className="pb-4 pt-6">
                            <CardTitle className="text-lg flex items-center gap-2 text-rose-400 font-black uppercase tracking-widest">
                                <TrendingDown className="h-5 w-5" />
                                Bearish Movers
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="divide-y divide-gray-800/50">
                                {losers.map((stock) => (
                                    <StockRow key={stock.symbol} stock={stock} color="rose" />
                                ))}
                            </div>
                            <Button variant="ghost" className="w-full h-12 text-[10px] font-black text-gray-500 hover:text-rose-400 hover:bg-rose-500/5 rounded-none uppercase tracking-widest">
                                View Full Loser List <ChevronRight className="ml-2 h-4 w-4" />
                            </Button>
                        </CardContent>
                    </Card>

                    {/* High Volume */}
                    <Card className="glass-card bg-gray-900/40 border-gray-800 border-2 rounded-2xl overflow-hidden group">
                        <div className="h-1.5 w-full bg-violet-500/50 shadow-lg shadow-violet-500/10" />
                        <CardHeader className="pb-4 pt-6">
                            <CardTitle className="text-lg flex items-center gap-2 text-violet-400 font-black uppercase tracking-widest">
                                <Activity className="h-5 w-5" />
                                Intraday Volume
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="divide-y divide-gray-800/50">
                                {intraday.map((stock) => (
                                    <StockRow key={stock.symbol} stock={stock} color="violet" isVolume />
                                ))}
                            </div>
                            <Button variant="ghost" className="w-full h-12 text-[10px] font-black text-gray-500 hover:text-violet-400 hover:bg-violet-500/5 rounded-none uppercase tracking-widest">
                                Analyze Activity <ChevronRight className="ml-2 h-4 w-4" />
                            </Button>
                        </CardContent>
                    </Card>
                </div>

                {/* --- Earnings Calendar --- */}
                <Card className="glass-card bg-gray-900/30 border-gray-800 border-2 rounded-2xl overflow-hidden mb-12">
                    <CardHeader className="bg-gray-900/20 border-b border-gray-800">
                        <CardTitle className="text-lg flex items-center gap-2 font-black text-white">
                            <CalendarIcon className="h-5 w-5 text-violet-400" />
                            Upcoming Earnings Calendar
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-x divide-y md:divide-y-0 divide-gray-800">
                            {CALENDAR.map((event, idx) => (
                                <div key={idx} className="p-6 hover:bg-white/5 transition-all group">
                                    <p className="text-[10px] font-black text-violet-400 uppercase tracking-widest mb-2">{event.date}</p>
                                    <h4 className="text-lg font-black text-white group-hover:text-violet-300 transition-colors">{event.company}</h4>
                                    <div className="flex items-center justify-between mt-3">
                                        <Badge variant="secondary" className="bg-gray-800 text-gray-400 font-bold border-gray-700">
                                            {event.period}
                                        </Badge>
                                        <div className="text-right">
                                            <p className="text-[8px] text-gray-500 font-black uppercase">Est. EPS</p>
                                            <p className="text-sm font-black text-white">₹{event.eps}</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* --- News Detail Modal --- */}
            <Dialog open={!!selectedNews} onOpenChange={() => setSelectedNews(null)}>
                <DialogContent className="max-w-2xl bg-gray-950 border-gray-800 text-white rounded-2xl border-2">
                    <DialogHeader>
                        <DialogTitle className="text-2xl font-black text-white">{selectedNews?.title}</DialogTitle>
                    </DialogHeader>
                    {selectedNews && (
                        <div className="space-y-6 pt-4">
                            <div className="flex items-center gap-2 text-xs text-gray-400">
                                <Badge className="bg-violet-600/20 text-violet-400 border-violet-600/30 font-black px-2">{selectedNews.source}</Badge>
                                <span>•</span>
                                <span className="font-bold">{selectedNews.time}</span>
                                <span>•</span>
                                <span className="text-violet-500/80 font-black uppercase tracking-tighter">{selectedNews.category}</span>
                            </div>
                            <p className="text-gray-300 leading-relaxed font-medium">
                                {selectedNews.summary}
                            </p>
                            <div className="pt-6 border-t border-gray-800">
                                <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-3">Impacted Instruments</p>
                                <div className="flex flex-wrap gap-2">
                                    {selectedNews.relatedStocks?.map((stock: string) => (
                                        <Badge key={stock} variant="outline" className="border-gray-800 bg-gray-900/50 hover:bg-violet-500/10 hover:border-violet-500/40 transition-all font-black px-3 py-1 text-xs">
                                            {stock}
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                            <div className="flex justify-end pt-4">
                                <Button className="bg-violet-600 hover:bg-violet-700 font-black rounded-xl px-8 shadow-lg shadow-violet-600/20" onClick={() => setSelectedNews(null)}>
                                    ACKNOWLEDGE
                                </Button>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
