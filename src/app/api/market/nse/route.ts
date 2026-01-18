import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { Decimal } from "@prisma/client/runtime/library";

// Mock NSE stock data
const NSE_STOCKS = [
    { symbol: "RELIANCE", name: "Reliance Industries Ltd", basePrice: 2850 },
    { symbol: "TCS", name: "Tata Consultancy Services Ltd", basePrice: 3950 },
    { symbol: "HDFCBANK", name: "HDFC Bank Ltd", basePrice: 1650 },
    { symbol: "INFY", name: "Infosys Ltd", basePrice: 1480 },
    { symbol: "ICICIBANK", name: "ICICI Bank Ltd", basePrice: 1050 },
    { symbol: "HINDUNILVR", name: "Hindustan Unilever Ltd", basePrice: 2450 },
    { symbol: "SBIN", name: "State Bank of India", basePrice: 625 },
    { symbol: "BHARTIARTL", name: "Bharti Airtel Ltd", basePrice: 1180 },
    { symbol: "ITC", name: "ITC Ltd", basePrice: 465 },
    { symbol: "KOTAKBANK", name: "Kotak Mahindra Bank Ltd", basePrice: 1780 },
    { symbol: "LT", name: "Larsen & Toubro Ltd", basePrice: 3250 },
    { symbol: "AXISBANK", name: "Axis Bank Ltd", basePrice: 1120 },
    { symbol: "ASIANPAINT", name: "Asian Paints Ltd", basePrice: 2890 },
    { symbol: "MARUTI", name: "Maruti Suzuki India Ltd", basePrice: 10500 },
    { symbol: "SUNPHARMA", name: "Sun Pharmaceutical Industries Ltd", basePrice: 1180 },
    { symbol: "TITAN", name: "Titan Company Ltd", basePrice: 3150 },
    { symbol: "BAJFINANCE", name: "Bajaj Finance Ltd", basePrice: 6850 },
    { symbol: "WIPRO", name: "Wipro Ltd", basePrice: 450 },
    { symbol: "ULTRACEMCO", name: "UltraTech Cement Ltd", basePrice: 9800 },
    { symbol: "NESTLEIND", name: "Nestle India Ltd", basePrice: 24500 },
    { symbol: "POWERGRID", name: "Power Grid Corporation of India Ltd", basePrice: 285 },
    { symbol: "TATAMOTORS", name: "Tata Motors Ltd", basePrice: 780 },
    { symbol: "NTPC", name: "NTPC Ltd", basePrice: 285 },
    { symbol: "HCLTECH", name: "HCL Technologies Ltd", basePrice: 1350 },
    { symbol: "TATASTEEL", name: "Tata Steel Ltd", basePrice: 128 },
    { symbol: "ONGC", name: "Oil and Natural Gas Corporation Ltd", basePrice: 245 },
    { symbol: "TECHM", name: "Tech Mahindra Ltd", basePrice: 1280 },
    { symbol: "COALINDIA", name: "Coal India Ltd", basePrice: 385 },
    { symbol: "JSWSTEEL", name: "JSW Steel Ltd", basePrice: 820 },
    { symbol: "ADANIENT", name: "Adani Enterprises Ltd", basePrice: 2650 },
];

function generatePriceChange(basePrice: number): { price: number; change: number } {
    const changePercent = (Math.random() - 0.5) * 4;
    const newPrice = basePrice * (1 + changePercent / 100);
    return {
        price: Math.round(newPrice * 100) / 100,
        change: Math.round(changePercent * 100) / 100,
    };
}

export async function GET() {
    try {
        const stocks = NSE_STOCKS.map((stock) => {
            const { price, change } = generatePriceChange(stock.basePrice);
            return {
                symbol: stock.symbol,
                name: stock.name,
                price,
                change,
            };
        });

        // Update database
        for (const stock of stocks) {
            await prisma.marketData.upsert({
                where: { symbol: stock.symbol },
                create: {
                    symbol: stock.symbol,
                    name: stock.name,
                    price: new Decimal(stock.price),
                    change: stock.change,
                },
                update: {
                    price: new Decimal(stock.price),
                    change: stock.change,
                },
            });
        }

        return NextResponse.json(stocks);
    } catch (error) {
        console.error("Market API error:", error);
        return NextResponse.json({ error: "Failed to fetch market data" }, { status: 500 });
    }
}
