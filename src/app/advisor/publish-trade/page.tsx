"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
    TrendingUp,
    ArrowUpRight,
    ArrowDownRight,
    Target,
    AlertTriangle,
    FileText,
    Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { Sparkline } from "@/components/Sparkline";

export default function PublishTradePage() {
    const router = useRouter();
    const { data: session } = useSession();
    const [isLoading, setIsLoading] = useState(false);

    const [symbol, setSymbol] = useState("");
    const [direction, setDirection] = useState<"BUY" | "SELL">("BUY");
    // entryPrice is now locked to market price
    const [targetPrice, setTargetPrice] = useState("");
    const [stopLoss, setStopLoss] = useState("");
    const [quantity, setQuantity] = useState("");
    const [notes, setNotes] = useState("");

    const { data: symbols } = trpc.market.getSymbols.useQuery(undefined);
    const { data: stockPrice } = trpc.market.getStockPrice.useQuery(
        { symbol },
        { enabled: !!symbol }
    );

    const publishMutation = trpc.trade.publish.useMutation({
        onSuccess: () => {
            toast.success("Trade published successfully!");
            router.push("/advisor/dashboard");
        },
        onError: (error) => {
            toast.error(error.message || "Failed to publish trade");
            setIsLoading(false);
        },
    });

    // Auto-fill entry price when symbol changes
    const handleSymbolChange = (value: string) => {
        setSymbol(value);
    };

    const calculateRiskReward = () => {
        if (!stockPrice || !targetPrice || !stopLoss) return null;

        const entry = stockPrice.price;
        const target = parseFloat(targetPrice);
        const sl = parseFloat(stopLoss);

        const risk = Math.abs(entry - sl);
        const reward = Math.abs(target - entry);

        if (risk === 0) return null;
        return (reward / risk).toFixed(2);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        if (!symbol || !stockPrice || !targetPrice || !stopLoss) {
            toast.error("Please fill all required fields");
            setIsLoading(false);
            return;
        }

        publishMutation.mutate({
            symbol,
            direction,
            // entryPrice is handled by backend
            targetPrice: parseFloat(targetPrice),
            stopLoss: parseFloat(stopLoss),
            quantity: quantity ? parseInt(quantity) : undefined,
            notes: notes || undefined,
        });
    };

    if (!session || session.user.role !== "ADVISOR") {
        return (
            <div className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center px-4">
                <AlertTriangle className="mb-4 h-12 w-12 text-amber-400" />
                <h2 className="text-2xl font-bold">Advisor Access Required</h2>
                <p className="mt-2 text-gray-400">Only verified advisors can publish trades.</p>
            </div>
        );
    }

    if (!session.user.isVerified) {
        return (
            <div className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center px-4">
                <AlertTriangle className="mb-4 h-12 w-12 text-amber-400" />
                <h2 className="text-2xl font-bold">Verification Required</h2>
                <p className="mt-2 text-gray-400">Please complete SEBI verification to publish trades.</p>
                <Button className="mt-4" onClick={() => router.push("/advisor/verify")}>
                    Complete Verification
                </Button>
            </div>
        );
    }

    const riskReward = calculateRiskReward();

    return (
        <div className="min-h-screen pb-12">
            <div className="border-b border-gray-800 bg-gray-950/50">
                <div className="container mx-auto px-4 py-8">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                    >
                        <h1 className="text-3xl font-bold">Publish Trade Signal</h1>
                        <p className="mt-2 text-gray-400">
                            Share your trading insights with subscribers
                        </p>
                    </motion.div>
                </div>
            </div>

            <div className="container mx-auto px-4 py-8">
                <div className="mx-auto max-w-2xl">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                    >
                        <Card className="glass-card">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Send className="h-5 w-5 text-violet-400" />
                                    Trade Details
                                </CardTitle>
                                <CardDescription>
                                    Entry price will be locked at current market price
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <form onSubmit={handleSubmit} className="space-y-6">
                                    {/* Symbol Selection */}
                                    <div className="space-y-2">
                                        <Label>Stock Symbol *</Label>
                                        <Select value={symbol} onValueChange={handleSymbolChange}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select NSE stock" />
                                            </SelectTrigger>
                                            <SelectContent className="max-h-60">
                                                {symbols?.map((s) => (
                                                    <SelectItem key={s.symbol} value={s.symbol}>
                                                        <span className="font-medium">{s.symbol}</span>
                                                        <span className="ml-2 text-gray-400">{s.name}</span>
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {stockPrice && (
                                            <div className="flex items-center gap-4 mt-2">
                                                <div className="bg-gray-900 border border-gray-800 rounded p-2">
                                                    <Sparkline symbol={symbol} width={120} height={40} color={stockPrice.change >= 0 ? "#10b981" : "#ef4444"} />
                                                </div>
                                                <p className="text-sm text-gray-400">
                                                    Current price: ₹{stockPrice.price.toFixed(2)}{" "}
                                                    <span className={stockPrice.change >= 0 ? "text-green-400" : "text-red-400"}>
                                                        ({stockPrice.change >= 0 ? "+" : ""}{stockPrice.change}%)
                                                    </span>
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    {/* Direction */}
                                    <div className="space-y-2">
                                        <Label>Direction *</Label>
                                        <div className="grid grid-cols-2 gap-3">
                                            <button
                                                type="button"
                                                onClick={() => setDirection("BUY")}
                                                className={`flex items-center justify-center gap-2 rounded-lg border p-4 transition-all ${direction === "BUY"
                                                    ? "border-green-500 bg-green-500/10 text-green-400"
                                                    : "border-gray-700 hover:border-gray-600"
                                                    }`}
                                            >
                                                <ArrowUpRight className="h-5 w-5" />
                                                <span className="font-medium">BUY</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setDirection("SELL")}
                                                className={`flex items-center justify-center gap-2 rounded-lg border p-4 transition-all ${direction === "SELL"
                                                    ? "border-red-500 bg-red-500/10 text-red-400"
                                                    : "border-gray-700 hover:border-gray-600"
                                                    }`}
                                            >
                                                <ArrowDownRight className="h-5 w-5" />
                                                <span className="font-medium">SELL</span>
                                            </button>
                                        </div>
                                    </div>

                                    {/* Price Inputs */}
                                    <div className="grid gap-4 md:grid-cols-2">
                                        <div className="space-y-2">
                                            <Label>Entry Price</Label>
                                            <div className="relative">
                                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">₹</span>
                                                <Input
                                                    disabled
                                                    value={stockPrice?.price.toFixed(2) ?? "—"}
                                                    className="pl-8 bg-gray-800/50"
                                                />
                                            </div>
                                            <p className="text-xs text-violet-400">Locked to Market Price</p>
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="target">Target Price *</Label>
                                            <div className="relative">
                                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">₹</span>
                                                <Input
                                                    id="target"
                                                    type="number"
                                                    step="0.01"
                                                    value={targetPrice}
                                                    onChange={(e) => setTargetPrice(e.target.value)}
                                                    className="pl-8"
                                                    placeholder="0.00"
                                                    required
                                                />
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="sl">Stop Loss *</Label>
                                            <div className="relative">
                                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">₹</span>
                                                <Input
                                                    id="sl"
                                                    type="number"
                                                    step="0.01"
                                                    value={stopLoss}
                                                    onChange={(e) => setStopLoss(e.target.value)}
                                                    className="pl-8"
                                                    placeholder="0.00"
                                                    required
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Risk/Reward Indicator */}
                                    {riskReward && (
                                        <div className="rounded-lg bg-gray-800/50 p-4">
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm text-gray-400">Risk/Reward Ratio</span>
                                                <span className={`font-semibold ${parseFloat(riskReward) >= 2 ? "text-green-400" : parseFloat(riskReward) >= 1 ? "text-yellow-400" : "text-red-400"}`}>
                                                    1:{riskReward}
                                                </span>
                                            </div>
                                        </div>
                                    )}

                                    {/* Quantity */}
                                    <div className="space-y-2">
                                        <Label htmlFor="quantity">Quantity (Optional)</Label>
                                        <Input
                                            id="quantity"
                                            type="number"
                                            value={quantity}
                                            onChange={(e) => setQuantity(e.target.value)}
                                            placeholder="Number of shares"
                                        />
                                    </div>

                                    {/* Notes */}
                                    <div className="space-y-2">
                                        <Label htmlFor="notes">Notes (Optional)</Label>
                                        <textarea
                                            id="notes"
                                            value={notes}
                                            onChange={(e) => setNotes(e.target.value)}
                                            placeholder="Technical analysis, rationale, etc."
                                            className="flex min-h-24 w-full rounded-lg border border-gray-700 bg-gray-800/50 px-3 py-2 text-sm text-gray-100 placeholder:text-gray-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                                            maxLength={500}
                                        />
                                        <p className="text-xs text-gray-500">{notes.length}/500 characters</p>
                                    </div>

                                    {/* Submit Button */}
                                    <Button type="submit" className="w-full" disabled={isLoading}>
                                        {isLoading ? (
                                            <span className="flex items-center gap-2">
                                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                                                Publishing...
                                            </span>
                                        ) : (
                                            <span className="flex items-center gap-2">
                                                <TrendingUp className="h-4 w-4" />
                                                Publish Trade Signal
                                            </span>
                                        )}
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>
                    </motion.div>
                </div>
            </div>
        </div>
    );
}
