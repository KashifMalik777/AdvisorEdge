"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
    createChart,
    ColorType,
    IChartApi,
    ISeriesApi,
    Time,
    CandlestickSeries,
    HistogramSeries,
    LineSeries,
    CrosshairMode,
    MouseEventParams,
    IPriceLine,
} from "lightweight-charts";
import { EMA, RSI } from "technicalindicators";
import { TwelveDataService, Candle } from "@/services/TwelveDataService";
import { Loader2, Timer } from "lucide-react";
import { toast } from "sonner";

interface OrderLines {
    entry?: number;
    stopLoss?: number;
    target?: number;
    side?: "buy" | "sell";
    onDragEnd?: (type: 'SL' | 'TP', price: number) => void;
}

interface TradingChartProps {
    symbol: string;
    timeframe: string;
    onTimeframeChange: (tf: string) => void;
    currentPrice: number;
    showEma20?: boolean;
    showEma50?: boolean;
    showRsi?: boolean;
    showVolume?: boolean;
    orderLines?: OrderLines;
    onPriceUpdate?: (price: number, changePercent: number) => void;
}

const TIMEFRAMES = ["1m", "5m", "15m", "1h"];

export function TradingChart({
    symbol,
    timeframe,
    onTimeframeChange,
    currentPrice,
    showEma20 = true,
    showEma50 = true,
    showRsi = false,
    showVolume = true,
    orderLines,
    onPriceUpdate
}: TradingChartProps) {
    const chartContainerRef = useRef<HTMLDivElement>(null);
    const chartRef = useRef<IChartApi | null>(null);
    const candleSeriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
    const volumeSeriesRef = useRef<ISeriesApi<"Histogram"> | null>(null);
    const ema20SeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
    const ema50SeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
    const rsiSeriesRef = useRef<ISeriesApi<"Line"> | null>(null);

    // Dynamic Refs for lines
    const entryLineRef = useRef<IPriceLine | null>(null);
    const slLineRef = useRef<IPriceLine | null>(null);
    const tpLineRef = useRef<IPriceLine | null>(null);

    const [isLoading, setIsLoading] = useState(false);
    const [countdown, setCountdown] = useState<string>("--");
    const candlesRef = useRef<Candle[]>([]);

    // 1. Implementation of Tick Movement & Timer
    useEffect(() => {
        const intervalMs = timeframe === '1m' ? 60000 : timeframe === '5m' ? 300000 : timeframe === '15m' ? 900000 : 3600000;

        const tickInterval = setInterval(() => {
            if (!candleSeriesRef.current || candlesRef.current.length === 0) return;

            // RESTORE ORIGINAL RANDOM MOVEMENT (±0.1%)
            const lastCandle = { ...candlesRef.current[candlesRef.current.length - 1] };
            const volatility = 0.001; // 0.1%
            const change = (Math.random() - 0.5) * 2 * volatility;

            // Enforce strict 2-decimal rounding for currency consistency
            lastCandle.close = Number((lastCandle.close * (1 + change)).toFixed(2));
            lastCandle.high = Math.max(lastCandle.high, lastCandle.close);
            lastCandle.low = Math.min(lastCandle.low, lastCandle.close);
            lastCandle.volume += Math.floor(Math.random() * 10000);

            candleSeriesRef.current.update({
                time: lastCandle.time as Time,
                open: lastCandle.open,
                high: lastCandle.high,
                low: lastCandle.low,
                close: lastCandle.close
            });

            // DRIVER: Sync back to parent
            if (onPriceUpdate) {
                const firstPrice = candlesRef.current[0]?.open || lastCandle.open;
                const changePct = ((lastCandle.close - firstPrice) / firstPrice) * 100;
                onPriceUpdate(lastCandle.close, changePct);
            }

            candlesRef.current[candlesRef.current.length - 1] = lastCandle;

            if (volumeSeriesRef.current) {
                volumeSeriesRef.current.update({
                    time: lastCandle.time as Time,
                    value: lastCandle.volume,
                    color: lastCandle.close >= lastCandle.open ? "rgba(16, 185, 129, 0.4)" : "rgba(239, 68, 68, 0.4)"
                });
            }
        }, 1000); // 1s sync for smoothness

        const countdownInterval = setInterval(() => {
            const now = Date.now();
            const remaining = intervalMs - (now % intervalMs);
            const mins = Math.floor(remaining / 60000);
            const secs = Math.floor((remaining % 60000) / 1000);
            setCountdown(`${mins}m ${secs}s`);

            if (remaining < 1000) {
                const last = candlesRef.current[candlesRef.current.length - 1];
                if (last) {
                    const newCandle = {
                        time: last.time + (intervalMs / 1000),
                        open: last.close,
                        high: last.close,
                        low: last.close,
                        close: last.close,
                        volume: 0
                    };
                    candlesRef.current.push(newCandle);
                    candleSeriesRef.current?.update({
                        time: newCandle.time as Time,
                        open: newCandle.open,
                        high: newCandle.high,
                        low: newCandle.low,
                        close: newCandle.close
                    });
                }
            }
        }, 1000);

        return () => {
            clearInterval(tickInterval);
            clearInterval(countdownInterval);
        };
    }, [timeframe, onPriceUpdate]);

    // 2. Data Fetching
    const loadData = useCallback(async () => {
        if (!chartContainerRef.current || !symbol) return;
        setIsLoading(true);
        try {
            const candles = await TwelveDataService.getInstance().getTimeSeries(symbol, timeframe);
            if (candles.length > 0 && candleSeriesRef.current) {
                candlesRef.current = candles;

                const mainData = candles.map(c => ({
                    time: c.time as Time,
                    open: c.open,
                    high: c.high,
                    low: c.low,
                    close: c.close
                }));
                candleSeriesRef.current.setData(mainData);

                if (volumeSeriesRef.current) {
                    volumeSeriesRef.current.setData(candles.map(c => ({
                        time: c.time as Time,
                        value: c.volume,
                        color: c.close >= c.open ? "rgba(16, 185, 129, 0.4)" : "rgba(239, 68, 68, 0.4)"
                    })));
                }

                updateIndicators(candles);
                chartRef.current?.timeScale().fitContent();
            }
        } finally {
            setIsLoading(false);
        }
    }, [symbol, timeframe]);

    const updateIndicators = (candles: Candle[]) => {
        const closes = candles.map(c => c.close);
        if (showEma20 && ema20SeriesRef.current && closes.length >= 20) {
            const ema = EMA.calculate({ period: 20, values: closes });
            ema20SeriesRef.current.setData(ema.map((v, i) => ({ time: candles[i + 19].time as Time, value: v })));
        }
        if (showEma50 && ema50SeriesRef.current && closes.length >= 50) {
            const ema = EMA.calculate({ period: 50, values: closes });
            ema50SeriesRef.current.setData(ema.map((v, i) => ({ time: candles[i + 49].time as Time, value: v })));
        }
        if (showRsi && rsiSeriesRef.current && closes.length >= 14) {
            const rsi = RSI.calculate({ period: 14, values: closes });
            rsiSeriesRef.current.setData(rsi.map((v, i) => ({ time: candles[i + 14].time as Time, value: v })));
        }
    };

    // 3. Initialize Chart & Drag Handlers
    useEffect(() => {
        if (!chartContainerRef.current) return;

        const chart = createChart(chartContainerRef.current, {
            layout: { background: { type: ColorType.Solid, color: "#0a0e1a" }, textColor: "#f8fafc" },
            grid: { vertLines: { color: "rgba(255, 255, 255, 0.05)" }, horzLines: { color: "rgba(255, 255, 255, 0.05)" } },
            width: chartContainerRef.current.clientWidth,
            height: chartContainerRef.current.clientHeight,
            crosshair: { mode: CrosshairMode.Normal },
            timeScale: { borderColor: "#1a1f2e", timeVisible: true, secondsVisible: true },
        });

        const candleSeries = chart.addSeries(CandlestickSeries, {
            upColor: "#10b981", downColor: "#ef4444", borderVisible: false, wickUpColor: "#10b981", wickDownColor: "#ef4444"
        });

        const volumeSeries = chart.addSeries(HistogramSeries, { priceFormat: { type: "volume" }, priceScaleId: "" });
        volumeSeries.priceScale().applyOptions({ scaleMargins: { top: 0.8, bottom: 0 } });

        const ema20 = chart.addSeries(LineSeries, { color: "#3b82f6", lineWidth: 2, title: "EMA 20" });
        const ema50 = chart.addSeries(LineSeries, { color: "#f59e0b", lineWidth: 2, title: "EMA 50" });
        const rsi = chart.addSeries(LineSeries, { color: "#a855f7", lineWidth: 1, priceScaleId: "rsi", title: "RSI" });

        chart.priceScale("rsi").applyOptions({ scaleMargins: { top: 0.8, bottom: 0 }, visible: true });

        chart.subscribeClick((param) => {
            if (!param.point || !orderLines?.onDragEnd || !candleSeriesRef.current) return;
            const price = candleSeriesRef.current.coordinateToPrice(param.point.y);
            if (price) {
                const slDist = orderLines.stopLoss ? Math.abs(price - orderLines.stopLoss) : Infinity;
                const tpDist = orderLines.target ? Math.abs(price - orderLines.target) : Infinity;
                const threshold = price * 0.015;

                if (slDist < tpDist && slDist < threshold) {
                    orderLines.onDragEnd('SL', price);
                    toast.info(`Stop Loss moved to ₹${price.toFixed(2)}`);
                } else if (tpDist < threshold) {
                    orderLines.onDragEnd('TP', price);
                    toast.info(`Take Profit moved to ₹${price.toFixed(2)}`);
                }
            }
        });

        chartRef.current = chart;
        candleSeriesRef.current = candleSeries;
        volumeSeriesRef.current = volumeSeries;
        ema20SeriesRef.current = ema20;
        ema50SeriesRef.current = ema50;
        rsiSeriesRef.current = rsi;

        loadData();

        const handleResize = () => {
            if (chartContainerRef.current) {
                chart.applyOptions({ width: chartContainerRef.current.clientWidth });
            }
        };
        window.addEventListener("resize", handleResize);

        return () => {
            window.removeEventListener("resize", handleResize);
            chart.remove();
        };
    }, [symbol]);

    // 4. Update Lines
    useEffect(() => {
        if (!candleSeriesRef.current) return;
        const series = candleSeriesRef.current;

        if (entryLineRef.current) series.removePriceLine(entryLineRef.current);
        if (slLineRef.current) series.removePriceLine(slLineRef.current);
        if (tpLineRef.current) series.removePriceLine(tpLineRef.current);

        if (orderLines?.entry) {
            entryLineRef.current = series.createPriceLine({
                price: orderLines.entry, color: orderLines.side === 'buy' ? '#10b981' : '#ef4444',
                lineWidth: 2, lineStyle: 0, axisLabelVisible: true, title: `FILL @ ₹${orderLines.entry.toFixed(2)}`,
            });
        }
        if (orderLines?.stopLoss) {
            slLineRef.current = series.createPriceLine({
                price: orderLines.stopLoss, color: '#ef4444',
                lineWidth: 2, lineStyle: 1, axisLabelVisible: true, title: 'SL (Click to move)',
            });
        }
        if (orderLines?.target) {
            tpLineRef.current = series.createPriceLine({
                price: orderLines.target, color: '#10b981',
                lineWidth: 2, lineStyle: 1, axisLabelVisible: true, title: 'TP (Click to move)',
            });
        }
    }, [orderLines]);

    return (
        <div className="relative w-full h-full bg-[#0a0e1a]">
            {/* Header */}
            <div className="absolute top-4 left-4 z-20 flex items-center gap-3">
                <div className="flex bg-[#1a1f2e] rounded-lg border border-gray-800 p-1">
                    {TIMEFRAMES.map(tf => (
                        <button key={tf} onClick={() => onTimeframeChange(tf)} className={`px-3 py-1 text-xs font-bold rounded transition-all ${timeframe === tf ? "bg-violet-600 text-white" : "text-gray-400 hover:text-white"}`}>{tf}</button>
                    ))}
                </div>
                <div className="bg-[#1a1f2e] border border-gray-800 px-3 py-1.5 rounded-lg flex items-center gap-2">
                    <span className="text-white font-bold">{symbol}</span>
                    <span className="text-[#10b981] font-mono">₹{(currentPrice || 0).toFixed(2)}</span>
                </div>
            </div>

            {/* Timer */}
            <div className="absolute top-4 right-4 z-20">
                <div className="bg-[#1a1f2e] border border-gray-800 px-3 py-1.5 rounded-lg flex items-center gap-2">
                    <Timer className="h-4 w-4 text-violet-400" />
                    <span className="text-xs font-mono text-gray-300">Next candle in: <span className="text-white font-bold">{countdown}</span></span>
                </div>
            </div>

            {isLoading && (
                <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/20 backdrop-blur-[2px]">
                    <Loader2 className="h-10 w-10 animate-spin text-violet-500" />
                </div>
            )}

            <div ref={chartContainerRef} className="w-full h-full" />
        </div>
    );
}
