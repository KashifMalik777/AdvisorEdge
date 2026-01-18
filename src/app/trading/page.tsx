"use client";

import { useState, useEffect, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import {
    TrendingUp,
    TrendingDown,
    Layers,
    Clock,
    Search,
    Wallet,
    Target,
    ShieldAlert,
    ChevronDown,
    Activity,
    History as HistoryIcon
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { TradingChart } from "@/components/TradingChart";
import { TwelveDataService } from "@/services/TwelveDataService";

// Indian Stocks Only (.NS)
const STOCK_LIST = [
    { symbol: "RELIANCE:NSE", name: "Reliance Industries" },
    { symbol: "TCS:NSE", name: "Tata Consultancy Services" },
    { symbol: "HDFCBANK:NSE", name: "HDFC Bank Ltd" },
    { symbol: "INFY:NSE", name: "Infosys Ltd" },
    { symbol: "ICICIBANK:NSE", name: "ICICI Bank Ltd" },
    { symbol: "HINDUNILVR:NSE", name: "Hindustan Unilever" },
    { symbol: "SBIN:NSE", name: "State Bank of India" },
    { symbol: "BHARTIARTL:NSE", name: "Bharti Airtel" },
];

function TradingContent() {
    const { data: session } = useSession();
    const searchParams = useSearchParams();
    const querySymbol = searchParams.get("symbol");

    // Validate if the query symbol is in our list or at least looks like a ticker
    const initialSymbol = useMemo(() => {
        if (!querySymbol) return "RELIANCE:NSE";
        // Ensure it has exchange suffix if missing, or use as is
        return querySymbol.includes(":") ? querySymbol : `${querySymbol}:NSE`;
    }, [querySymbol]);

    const [selectedStock, setSelectedStock] = useState(initialSymbol);

    // Sync state if query param changes after initial load
    useEffect(() => {
        if (querySymbol) {
            const formatted = querySymbol.includes(":") ? querySymbol : `${querySymbol}:NSE`;
            setSelectedStock(formatted);
        }
    }, [querySymbol]);
    const [timeframe, setTimeframe] = useState("5m");
    const [side, setSide] = useState<"buy" | "sell">("buy");
    const [orderType, setOrderType] = useState<"market" | "limit">("market");
    const [quantity, setQuantity] = useState(50);
    const [price, setPrice] = useState(0);
    const [stopLoss, setStopLoss] = useState(0);
    const [takeProfit, setTakeProfit] = useState(0);

    // Indicator Toggles
    const [showEma20, setShowEma20] = useState(true);
    const [showEma50, setShowEma50] = useState(true);
    const [showRsi, setShowRsi] = useState(false);

    // Market Data
    const [marketPrice, setMarketPrice] = useState(0);
    const [priceChange, setPriceChange] = useState(0);

    // Initial price & defaults when market price updates
    useEffect(() => {
        if (marketPrice > 0) {
            setPrice(marketPrice);

            // Dynamic TP/SL update whenever market price moves (Synced 3s)
            const newSL = Number((marketPrice * 0.985).toFixed(2));
            const newTP = Number((marketPrice * 1.02).toFixed(2));
            setStopLoss(newSL);
            setTakeProfit(newTP);

            console.log(`[RA HUB SYNC] TP/SL Updated: Price=${marketPrice}, SL=${newSL}, TP=${newTP}`);
        }
    }, [marketPrice, selectedStock]);

    // Real-time Order Data
    const utils = trpc.useUtils();
    const { data: recentOrders } = trpc.order.getMyOrders.useQuery(undefined, { refetchInterval: 30000 });
    const { data: positions } = trpc.order.getMyPositions.useQuery(undefined, { refetchInterval: 30000 });

    const placeOrderMutation = trpc.order.placeOrder.useMutation({
        onSuccess: (data) => {
            toast.success(`Success! Order filled for ${data.quantity} ${data.symbol}`);
            utils.order.getMyOrders.invalidate();
            utils.order.getMyPositions.invalidate();
        },
        onError: (err) => toast.error(err.message),
    });

    const closePositionMutation = trpc.order.closePosition.useMutation({
        onSuccess: () => {
            toast.success("Position closed successfully");
            utils.order.getMyOrders.invalidate();
            utils.order.getMyPositions.invalidate();
        },
        onError: (err) => toast.error(err.message),
    });

    const { data: allSignals, error: allSignalsError } = trpc.trade.getSignalsFeed.useQuery({ limit: 50 }, {
        refetchInterval: 30000,
        retry: 1,
    });
    const { data: copiedSignals, error: copiedSignalsError } = trpc.trade.getMyCopiedTrades.useQuery({}, {
        refetchInterval: 30000,
        retry: 1,
    });

    useEffect(() => {
        if (allSignalsError) console.error("[TradingPage] allSignalsError:", allSignalsError);
        if (copiedSignalsError) console.error("[TradingPage] copiedSignalsError:", copiedSignalsError);
    }, [allSignalsError, copiedSignalsError]);

    const copyTradeMutation = trpc.trade.copy.useMutation({
        onSuccess: () => {
            toast.success("Trade copied successfully!");
            utils.trade.getMyCopiedTrades.invalidate();
        },
        onError: (err) => toast.error(err.message),
    });

    // Initial price load on symbol change (without interval)
    useEffect(() => {
        const fetchPrice = async () => {
            try {
                const response = await fetch(`/api/market/quote?symbol=${selectedStock}`);
                if (response.ok) {
                    const data = await response.json();
                    if (data.price) {
                        setMarketPrice(data.price);
                        setPriceChange(data.change_percent || 0);
                    }
                }
            } catch (error) {
                console.error("Initial load error:", error);
            }
        };
        fetchPrice();
    }, [selectedStock]);

    const handlePlaceOrder = () => {
        placeOrderMutation.mutate({
            symbol: selectedStock,
            side,
            type: orderType,
            quantity,
            price: orderType === "limit" ? price : marketPrice,
            stopLoss: Number(stopLoss) > 0 ? Number(stopLoss) : undefined,
            target: Number(takeProfit) > 0 ? Number(takeProfit) : undefined,
        });
    };

    // Derived values for chart lines
    const chartOrderLines = useMemo(() => {
        const pos = positions?.find(p => p.symbol === selectedStock);
        return {
            entry: pos ? Number(pos.avgPrice) : undefined,
            stopLoss: Number(stopLoss) > 0 ? Number(stopLoss) : undefined,
            target: Number(takeProfit) > 0 ? Number(takeProfit) : undefined,
            side: pos ? (pos.quantity > 0 ? 'buy' as const : 'sell' as const) : side,
            onDragEnd: (type: 'SL' | 'TP', newPrice: number) => {
                if (type === 'SL') setStopLoss(Number(newPrice.toFixed(2)));
                if (type === 'TP') setTakeProfit(Number(newPrice.toFixed(2)));
            }
        };
    }, [positions, selectedStock, stopLoss, takeProfit, side]);

    // Live injected positions for real-time P&L
    const livePositions = useMemo(() => {
        if (!positions) return [];
        return positions.map((pos: any) => {
            if (pos.symbol === selectedStock) {
                const currentPrice = marketPrice || Number(pos.currentPrice);
                const pl = Number(((currentPrice - Number(pos.avgPrice)) * pos.quantity).toFixed(2));
                return {
                    ...pos,
                    currentPrice: Number(currentPrice.toFixed(2)),
                    unrealizedPl: pl
                };
            }
            return pos;
        });
    }, [positions, selectedStock, marketPrice]);

    return (
        <div className="min-h-screen bg-[#0a0e1a] text-white flex flex-col">
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-[360px_1fr] overflow-hidden">
                {/* 25% Left Panel: Order Ticket */}
                <div className="border-r border-gray-800 bg-[#0d111d] flex flex-col overflow-y-auto no-scrollbar">
                    <div className="p-4 space-y-6">
                        {/* Selector */}
                        <div className="space-y-4">
                            <Select value={selectedStock} onValueChange={setSelectedStock}>
                                <SelectTrigger className="h-12 bg-[#1a1f2e] border-gray-700 text-lg font-bold">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-[#1a1f2e] border-gray-700">
                                    {STOCK_LIST.map(s => (
                                        <SelectItem key={s.symbol} value={s.symbol}>
                                            <div className="flex flex-col py-1">
                                                <span className="font-bold">{s.symbol}</span>
                                                <span className="text-[10px] text-gray-500 uppercase">{s.name}</span>
                                            </div>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            <div className="bg-[#1a1f2e] border border-gray-800 rounded-lg p-3">
                                <div className="flex justify-between items-center mb-1">
                                    <span className="text-gray-400 text-xs text-nowrap">Market Price</span>
                                    <span className={`text-[10px] font-bold ${priceChange >= 0 ? "text-green-500" : "text-red-500"}`}>
                                        {priceChange >= 0 ? "▲" : "▼"} {priceChange > 0 ? "+" : ""}{priceChange.toFixed(2)}%
                                    </span>
                                </div>
                                <div className="text-2xl font-black text-white font-mono">
                                    ₹{marketPrice.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </div>
                            </div>
                        </div>

                        {/* Order Form */}
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-2 bg-gray-950 p-1 rounded-xl border border-gray-800">
                                <button
                                    onClick={() => setSide("buy")}
                                    className={`py-3 rounded-lg text-sm font-black transition-all ${side === "buy" ? "bg-green-600 text-white shadow-lg" : "text-gray-500 hover:text-white"}`}
                                >
                                    BUY
                                </button>
                                <button
                                    onClick={() => setSide("sell")}
                                    className={`py-3 rounded-lg text-sm font-black transition-all ${side === "sell" ? "bg-red-600 text-white shadow-lg" : "text-gray-500 hover:text-white"}`}
                                >
                                    SELL
                                </button>
                            </div>

                            <div className="space-y-4 bg-[#151926] p-4 rounded-xl border border-gray-800">
                                <div className="flex items-center justify-between text-[10px] font-black text-gray-500 uppercase tracking-widest">
                                    <span>Order Type</span>
                                    <div className="flex gap-4">
                                        <button onClick={() => setOrderType("market")} className={orderType === "market" ? "text-violet-400" : ""}>Market</button>
                                        <button onClick={() => setOrderType("limit")} className={orderType === "limit" ? "text-violet-400" : ""}>Limit</button>
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <div className="space-y-1.5">
                                        <Label className="text-[10px] text-gray-400 uppercase font-black">Quantity</Label>
                                        <div className="relative">
                                            <Input
                                                type="number"
                                                value={quantity}
                                                onChange={(e) => setQuantity(parseInt(e.target.value))}
                                                className="bg-[#0a0e1a] border-gray-800 h-11 font-bold text-lg"
                                            />
                                            <div className="absolute right-2 top-1.5 flex gap-1">
                                                <button onClick={() => setQuantity(q => Math.max(1, q - 10))} className="h-8 w-8 bg-gray-800 rounded flex items-center justify-center">-</button>
                                                <button onClick={() => setQuantity(q => q + 10)} className="h-8 w-8 bg-gray-800 rounded flex items-center justify-center">+</button>
                                            </div>
                                        </div>
                                    </div>

                                    {orderType === "limit" && (
                                        <div className="space-y-1.5">
                                            <Label className="text-[10px] text-gray-400 uppercase font-black">Limit Price</Label>
                                            <input
                                                type="number"
                                                value={price}
                                                onChange={(e) => setPrice(parseFloat(e.target.value))}
                                                className="w-full h-11 bg-[#0a0e1a] border border-gray-800 rounded-md px-3 text-sm font-mono text-white focus:outline-none focus:border-violet-500"
                                            />
                                        </div>
                                    )}

                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="space-y-1.5">
                                            <Label className="text-[10px] text-red-400 uppercase flex items-center gap-1 font-black">
                                                <ShieldAlert size={10} /> SL
                                            </Label>
                                            <Input
                                                type="number"
                                                value={stopLoss}
                                                onChange={(e) => setStopLoss(parseFloat(e.target.value))}
                                                className="bg-[#0a0e1a] border-gray-800 h-11 text-red-400 font-bold"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label className="text-[10px] text-green-400 uppercase flex items-center gap-1 font-black">
                                                <Target size={10} /> TP
                                            </Label>
                                            <input
                                                type="number"
                                                value={takeProfit}
                                                onChange={(e) => setTakeProfit(parseFloat(e.target.value))}
                                                className="w-full h-11 bg-[#0a0e1a] border border-gray-800 rounded-md px-3 text-sm font-mono text-white focus:outline-none focus:border-violet-500"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-2 border-t border-white/5">
                                    <div className="flex justify-between text-[10px] text-gray-400 uppercase font-black mb-1">
                                        <span>Estimated Total</span>
                                        <span className="text-white font-mono">₹{(quantity * (orderType === "limit" ? price : marketPrice) * 1.001).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                    </div>
                                    <Button
                                        onClick={handlePlaceOrder}
                                        disabled={placeOrderMutation.isPending || marketPrice === 0}
                                        className={`w-full h-14 text-lg font-black tracking-tighter mt-2 shadow-xl ${side === 'buy' ? 'bg-green-600 hover:bg-green-700 shadow-green-900/20' : 'bg-red-600 hover:bg-red-700 shadow-red-900/20'}`}
                                    >
                                        {placeOrderMutation.isPending ? "PROCESSING..." : `PLACE ${side.toUpperCase()} ORDER`}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 75% Right Panel: Professional Chart */}
                <div className="flex flex-col relative bg-[#0a0e1a]">
                    <div className="flex-1 min-h-0 bg-[#0a0e1a]">
                        <TradingChart
                            symbol={selectedStock}
                            timeframe={timeframe}
                            onTimeframeChange={setTimeframe}
                            currentPrice={marketPrice}
                            onPriceUpdate={(p, cp) => {
                                setMarketPrice(p);
                                setPriceChange(cp);
                            }}
                            showEma20={showEma20}
                            showEma50={showEma50}
                            showRsi={showRsi}
                            orderLines={chartOrderLines}
                        />
                    </div>

                    {/* Indicators Footer Toolbar */}
                    <div className="h-12 border-t border-gray-800 bg-[#0d111d] flex items-center justify-between px-4 z-40">
                        <div className="flex items-center gap-6">
                            <label className="flex items-center gap-2 cursor-pointer group">
                                <input type="checkbox" checked={showEma20} onChange={e => setShowEma20(e.target.checked)} className="accent-blue-500" />
                                <span className={`text-[10px] font-black uppercase ${showEma20 ? "text-blue-400" : "text-gray-600"}`}>EMA 20</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer group">
                                <input type="checkbox" checked={showEma50} onChange={e => setShowEma50(e.target.checked)} className="accent-orange-500" />
                                <span className={`text-[10px] font-black uppercase ${showEma50 ? "text-orange-400" : "text-gray-600"}`}>EMA 50</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer group">
                                <input type="checkbox" checked={showRsi} onChange={e => setShowRsi(e.target.checked)} className="accent-purple-500" />
                                <span className={`text-[10px] font-black uppercase ${showRsi ? "text-purple-400" : "text-gray-600"}`}>RSI</span>
                            </label>
                        </div>
                        <div className="text-[9px] text-gray-500 font-black uppercase tracking-widest flex items-center gap-2">
                            <Clock size={12} /> Live Simulation • {timeframe} Intraday
                        </div>
                    </div>

                    {/* Bottom Portfolio Drawer Area (Overlay/Toggle or Static) */}
                    <div className="h-[400px] border-t border-gray-800 bg-[#0d111d] overflow-hidden">
                        <Tabs defaultValue="positions" className="h-full flex flex-col">
                            <TabsList className="bg-transparent border-b border-gray-800 w-full justify-start h-auto p-0 rounded-none gap-8 px-6">
                                <TabsTrigger value="positions" className="data-[state=active]:bg-transparent data-[state=active]:text-violet-500 data-[state=active]:border-b-2 data-[state=active]:border-violet-500 rounded-none px-0 py-4 text-[10px] font-black uppercase tracking-widest border-b-2 border-transparent">Open Positions</TabsTrigger>
                                <TabsTrigger value="signals" className="data-[state=active]:bg-transparent data-[state=active]:text-violet-500 data-[state=active]:border-b-2 data-[state=active]:border-violet-500 rounded-none px-0 py-4 text-[10px] font-black uppercase tracking-widest border-b-2 border-transparent">Signal Feed</TabsTrigger>
                                <TabsTrigger value="copied" className="data-[state=active]:bg-transparent data-[state=active]:text-violet-500 data-[state=active]:border-b-2 data-[state=active]:border-violet-500 rounded-none px-0 py-4 text-[10px] font-black uppercase tracking-widest border-b-2 border-transparent">Copied Signals</TabsTrigger>
                                <TabsTrigger value="history" className="data-[state=active]:bg-transparent data-[state=active]:text-violet-500 data-[state=active]:border-b-2 data-[state=active]:border-violet-500 rounded-none px-0 py-4 text-[10px] font-black uppercase tracking-widest border-b-2 border-transparent">History</TabsTrigger>
                            </TabsList>

                            <div className="flex-1 overflow-y-auto no-scrollbar">
                                <TabsContent value="positions" className="m-0 p-0">
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left">
                                            <thead className="bg-[#1a1f2e] text-gray-500 text-[9px] font-black uppercase tracking-widest border-b border-gray-800">
                                                <tr>
                                                    <th className="py-3 px-6">Symbol</th>
                                                    <th className="py-3 px-6">Quantity</th>
                                                    <th className="py-3 px-6">Avg Price</th>
                                                    <th className="py-3 px-6">Current Price</th>
                                                    <th className="py-3 px-6">Unrealized P&L</th>
                                                    <th className="py-3 px-6 text-right">Action</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-800/50">
                                                {livePositions.map((pos) => (
                                                    <tr key={pos.id} className="hover:bg-white/5 transition-colors">
                                                        <td className="py-4 px-6 text-sm font-black text-white">{pos.symbol}</td>
                                                        <td className="py-4 px-6 text-sm font-mono text-gray-300">{pos.quantity}</td>
                                                        <td className="py-4 px-6 text-sm font-mono text-gray-300">₹{Number(pos.avgPrice).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                                        <td className="py-4 px-6 text-sm font-mono text-white">₹{Number(pos.currentPrice).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                                        <td className={`py-4 px-6 text-sm font-mono font-black ${Number(pos.unrealizedPl) >= 0 ? "text-green-500" : "text-red-500"}`}>
                                                            {Number(pos.unrealizedPl) >= 0 ? "+" : ""}₹{Number(pos.unrealizedPl).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                        </td>
                                                        <td className="py-4 px-6 text-right">
                                                            <Button
                                                                size="sm"
                                                                variant="ghost"
                                                                onClick={() => closePositionMutation.mutate({ symbol: pos.symbol })}
                                                                disabled={closePositionMutation.isPending}
                                                                className="h-8 text-[10px] font-black bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all rounded-md"
                                                            >
                                                                {closePositionMutation.isPending ? "CLOSING..." : "CLOSE"}
                                                            </Button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                        {livePositions.length === 0 && (
                                            <div className="py-16 text-center text-gray-500 text-[10px] font-black uppercase tracking-[0.2em]">
                                                No active positions discovered
                                            </div>
                                        )}
                                    </div>
                                </TabsContent>

                                <TabsContent value="signals" className="m-0 p-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
                                        {allSignals?.map((sig) => (
                                            <div key={sig.id} className="bg-[#1a1f2e] border border-gray-800 rounded-xl p-5 space-y-4 hover:border-violet-500/50 transition-all group relative overflow-hidden">
                                                <div className="absolute top-0 right-0 w-32 h-32 bg-violet-600/5 blur-3xl rounded-full -mr-16 -mt-16" />
                                                <div className="flex justify-between items-start relative z-10">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-10 h-10 rounded-full bg-violet-600/10 flex items-center justify-center border border-violet-500/10">
                                                            <Target size={18} className="text-violet-400" />
                                                        </div>
                                                        <div>
                                                            <div className="text-sm font-black text-white">{sig.advisor.user.name}</div>
                                                            <div className="text-[10px] text-gray-500 font-black uppercase tracking-tighter">{sig.symbol}</div>
                                                        </div>
                                                    </div>
                                                    <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${sig.direction === 'BUY' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                                                        {sig.direction}
                                                    </div>
                                                </div>
                                                <div className="grid grid-cols-2 gap-4 relative z-10">
                                                    <div className="bg-[#0a0e1a] p-3 rounded-lg border border-gray-800">
                                                        <div className="text-[9px] text-gray-500 font-black uppercase mb-1">Entry</div>
                                                        <div className="text-sm font-mono font-bold text-white">₹{Number(sig.entryPrice).toLocaleString()}</div>
                                                    </div>
                                                    <div className="bg-[#0a0e1a] p-3 rounded-lg border border-gray-800">
                                                        <div className="text-[9px] text-gray-500 font-black uppercase mb-1">Target</div>
                                                        <div className="text-sm font-mono font-bold text-green-500">₹{Number(sig.targetPrice).toLocaleString()}</div>
                                                    </div>
                                                </div>
                                                <Button
                                                    className="w-full h-10 text-[10px] font-black bg-violet-600 hover:bg-violet-700 shadow-lg shadow-violet-900/20 relative z-10"
                                                    onClick={() => copyTradeMutation.mutate({ tradeId: sig.id })}
                                                    disabled={copyTradeMutation.isPending}
                                                >
                                                    {copyTradeMutation.isPending ? "COPYING..." : "COPY SIGNAL"}
                                                </Button>
                                            </div>
                                        ))}
                                        {(!allSignals || allSignals.length === 0) && (
                                            <div className="col-span-full py-12 text-center text-gray-500 text-[10px] font-black uppercase tracking-widest">
                                                Awaiting new alpha signals...
                                            </div>
                                        )}
                                    </div>
                                </TabsContent>

                                <TabsContent value="copied" className="m-0 p-0">
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left">
                                            <thead className="bg-[#1a1f2e] text-gray-500 text-[9px] font-black uppercase tracking-widest border-b border-gray-800">
                                                <tr>
                                                    <th className="py-3 px-6">Advisor</th>
                                                    <th className="py-3 px-6">Symbol</th>
                                                    <th className="py-3 px-6">Entry</th>
                                                    <th className="py-3 px-6">Stop Loss</th>
                                                    <th className="py-3 px-6">Target</th>
                                                    <th className="py-3 px-6">Action</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-800/50">
                                                {copiedSignals?.map((sig) => (
                                                    <tr key={sig.id} className="hover:bg-white/5 transition-colors">
                                                        <td className="py-4 px-6 text-sm font-black text-white">{sig.advisor.user.name}</td>
                                                        <td className="py-4 px-6 text-sm font-mono font-bold text-violet-400">{sig.symbol}</td>
                                                        <td className="py-4 px-6 text-sm font-mono">₹{Number(sig.entryPrice).toLocaleString()}</td>
                                                        <td className="py-4 px-6 text-sm font-mono text-red-400">₹{Number(sig.stopLoss).toLocaleString()}</td>
                                                        <td className="py-4 px-6 text-sm font-mono text-green-400">₹{Number(sig.targetPrice).toLocaleString()}</td>
                                                        <td className="py-4 px-6">
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                className="h-8 text-[10px] font-black border-violet-500/20 text-violet-400 hover:bg-violet-500 hover:text-white"
                                                            >
                                                                VIEW PERFORMANCE
                                                            </Button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                        {(!copiedSignals || copiedSignals.length === 0) && (
                                            <div className="py-20 text-center text-gray-500 text-[10px] font-black uppercase tracking-widest">
                                                No signals copied yet. Explore the feed!
                                            </div>
                                        )}
                                    </div>
                                </TabsContent>

                                <TabsContent value="history" className="m-0 p-0">
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left">
                                            <thead className="bg-[#1a1f2e] text-gray-500 text-[9px] font-black uppercase tracking-widest border-b border-gray-800">
                                                <tr>
                                                    <th className="py-3 px-6">Date</th>
                                                    <th className="py-3 px-6">Symbol</th>
                                                    <th className="py-3 px-6">Side</th>
                                                    <th className="py-3 px-6">Quantity</th>
                                                    <th className="py-3 px-6">Price</th>
                                                    <th className="py-3 px-6">Status</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-800/50">
                                                {recentOrders?.map((ord) => (
                                                    <tr key={ord.id} className="hover:bg-white/5 transition-colors">
                                                        <td className="py-4 px-6 text-[10px] font-mono text-gray-400">{new Date(ord.createdAt).toLocaleString()}</td>
                                                        <td className="py-4 px-6 text-sm font-black text-white">{ord.symbol}</td>
                                                        <td className={`py-4 px-6 text-[10px] font-black uppercase tracking-widest ${ord.side === 'buy' ? 'text-green-500' : 'text-red-500'}`}>{ord.side}</td>
                                                        <td className="py-4 px-6 text-sm font-mono text-gray-300">{ord.quantity}</td>
                                                        <td className="py-4 px-6 text-sm font-mono text-white">₹{ord.fillPrice ? Number(ord.fillPrice).toLocaleString() : Number(ord.price).toLocaleString()}</td>
                                                        <td className="py-4 px-6">
                                                            <span className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest ${ord.status === 'filled' ? 'bg-green-500/10 text-green-500' : 'bg-yellow-500/10 text-yellow-500'}`}>
                                                                {ord.status}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                        {(!recentOrders || recentOrders.length === 0) && (
                                            <div className="py-20 text-center text-gray-500 text-[10px] font-black uppercase tracking-widest">
                                                No trade history recorded
                                            </div>
                                        )}
                                    </div>
                                </TabsContent>
                            </div>
                        </Tabs>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function TradingPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-black flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-violet-500"></div>
            </div>
        }>
            <TradingContent />
        </Suspense>
    );
}
