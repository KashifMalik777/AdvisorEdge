import { prisma } from "./prisma";

const API_KEY = process.env.ALPHA_VANTAGE_KEY;
const BASE_URL = "https://www.alphavantage.co/query";

// Types for Alpha Vantage Responses
interface GlobalQuoteResponse {
    "Global Quote": {
        "01. symbol": string;
        "02. open": string;
        "03. high": string;
        "04. low": string;
        "05. price": string;
        "06. volume": string;
        "07. latest trading day": string;
        "08. previous close": string;
        "09. change": string;
        "10. change percent": string;
    };
}

interface MarketDataInput {
    price: number;
    change: number;
    changePercent: number;
    volume: number;
    open: number;
    high: number;
    low: number;
    prevClose: number;
}

// Rate Limiting Mock (In-memory simple tracker)
let apiCallCount = 0;
const MAX_CALLS_PER_MINUTE = 5;
setInterval(() => { apiCallCount = 0; }, 60000);

// Helper to handle rate limits and fallbacks
async function fetchWithFallback(symbol: string, type: 'QUOTE' | 'INTRADAY') {
    if (!API_KEY) throw new Error("ALPHA_VANTAGE_KEY is not set");

    if (apiCallCount >= MAX_CALLS_PER_MINUTE) {
        console.warn(`Rate limit reached for ${symbol}. Using cached or fallback data.`);
        return getCachedMarketData(symbol);
    }

    try {
        apiCallCount++;
        const functionName = type === 'QUOTE' ? 'GLOBAL_QUOTE' : 'TIME_SERIES_INTRADAY';
        const url = `${BASE_URL}?function=${functionName}&symbol=${symbol}&apikey=${API_KEY}`;

        const response = await fetch(url);
        const data = await response.json();

        if (data["Note"] || data["Information"]) {
            // API limit hit message from AV
            console.warn("Alpha Vantage Limit Hit:", data);
            return getCachedMarketData(symbol);
        }

        if (type === 'QUOTE' && data["Global Quote"]) {
            const quote = (data as GlobalQuoteResponse)["Global Quote"];
            if (!quote) return getCachedMarketData(symbol);

            return updateMarketDataCache(symbol, {
                price: parseFloat(quote["05. price"]) || 0,
                change: parseFloat(quote["09. change"]) || 0,
                changePercent: parseFloat(quote["10. change percent"].replace("%", "")) || 0,
                volume: parseInt(quote["06. volume"]) || 0,
                open: parseFloat(quote["02. open"]) || 0,
                high: parseFloat(quote["03. high"]) || 0,
                low: parseFloat(quote["04. low"]) || 0,
                prevClose: parseFloat(quote["08. previous close"]) || 0,
            });
        }

        return null;
    } catch (error) {
        console.error("Alpha Vantage Fetch Error:", error);
        return getCachedMarketData(symbol);
    }
}

async function getCachedMarketData(symbol: string) {
    try {
        const data = await prisma.marketData.findUnique({
            where: { symbol },
        });
        return data;
    } catch (error) {
        console.error("DB Cache Fetch Error:", error);
        return null;
    }
}

async function updateMarketDataCache(symbol: string, data: MarketDataInput) {
    // Safe conversion for BigInt
    const volumeBigInt = BigInt(Math.floor(data.volume));

    return prisma.marketData.upsert({
        where: { symbol },
        update: {
            price: data.price,
            change: data.change,
            changePercent: data.changePercent,
            volume: volumeBigInt,
            open: data.open,
            high: data.high,
            low: data.low,
            prevClose: data.prevClose,
        },
        create: {
            symbol,
            name: symbol, // Add name fallback
            price: data.price,
            change: data.change,
            changePercent: data.changePercent,
            volume: volumeBigInt,
            open: data.open,
            high: data.high,
            low: data.low,
            prevClose: data.prevClose,
        },
    });
}

export const AlphaVantage = {
    getQuote: async (symbol: string) => fetchWithFallback(symbol, 'QUOTE'),
};
