"use client";

import { useEffect, useRef } from "react";
import { createChart, ColorType, IChartApi, Time, AreaSeries } from "lightweight-charts";
import { TwelveDataService } from "@/services/TwelveDataService";

interface SparklineProps {
    symbol: string;
    width?: number;
    height?: number;
    color?: string;
}

export function Sparkline({ symbol, width = 120, height = 50, color = "#8b5cf6" }: SparklineProps) {
    const chartContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!chartContainerRef.current) return;

        const chart = createChart(chartContainerRef.current, {
            layout: {
                background: { type: ColorType.Solid, color: "transparent" },
                textColor: "transparent",
            },
            grid: { vertLines: { visible: false }, horzLines: { visible: false } },
            width: width,
            height: height,
            timeScale: { visible: false },
            rightPriceScale: { visible: false },
            handleScroll: false,
            handleScale: false,
            crosshair: {
                mode: 0,
                vertLine: { visible: false },
                horzLine: { visible: false },
            },
        });

        const lineSeries = chart.addSeries(AreaSeries, {
            lineColor: color,
            topColor: `${color}44`,
            bottomColor: "transparent",
            lineWidth: 2,
            priceLineVisible: false,
            lastValueVisible: false,
            crosshairMarkerVisible: false,
        });

        TwelveDataService.getInstance().getTimeSeries(symbol, '1h', 24).then(candles => {
            if (candles.length > 0) {
                const data = candles.map(c => ({
                    time: c.time as Time,
                    value: c.close,
                }));
                lineSeries.setData(data);
                chart.timeScale().fitContent();
            }
        });

        return () => chart.remove();
    }, [symbol, width, height, color]);

    return <div ref={chartContainerRef} />;
}
