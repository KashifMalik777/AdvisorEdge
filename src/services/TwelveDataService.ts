import axios from 'axios';
import { SUPPORTED_STOCKS, generatePriceChange } from '@/lib/market';

export type Timeframe = '1min' | '5min' | '15min' | '1h' | '4h' | '1day';

export interface Candle {
    time: number;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
}

export interface Quote {
    symbol: string;
    price: number;
    change: number;
    change_percent: number;
    datetime: string;
}

/**
 * TwelveDataService with Extreme Resilience for Basic 8 Plan
 */
export class TwelveDataService {
    private static instance: TwelveDataService;
    private apiKey: string;
    private baseUrl: string;

    // Cache & Control
    private cache: Map<string, { timestamp: number; data: any }>;
    private inFlight: Map<string, Promise<any>>;

    // Rate Limiting (Strict 8 per minute)
    private requestHistory: number[] = [];
    private lockoutUntil: number = 0;
    private lastRequestTime: number = 0;

    private constructor() {
        this.apiKey = process.env.NEXT_PUBLIC_TWELVE_DATA_API_KEY || '68ca3fb3fadc428382af33606a0aa6a3';
        this.baseUrl = process.env.NEXT_PUBLIC_TWELVE_DATA_BASE_URL || 'https://api.twelvedata.com';
        this.cache = new Map();
        this.inFlight = new Map();
    }

    public static getInstance(): TwelveDataService {
        if (!TwelveDataService.instance) TwelveDataService.instance = new TwelveDataService();
        return TwelveDataService.instance;
    }

    /**
     * Checks if we can make a request based on the 8 req/min limit
     */
    private canRequest(): boolean {
        const now = Date.now();
        if (now < this.lockoutUntil) return false;

        // Clean up history older than 60s
        this.requestHistory = this.requestHistory.filter(t => now - t < 60000);

        // 7 (instead of 8) for safety margin
        return this.requestHistory.length < 7;
    }

    private registerRequest() {
        this.requestHistory.push(Date.now());
        this.lastRequestTime = Date.now();
    }

    private triggerLockout(durationMs: number = 60000) {
        console.warn(`[TwelveData] RATE LIMIT HIT. Entering Lockout for ${durationMs / 1000}s.`);
        this.lockoutUntil = Date.now() + durationMs;
    }

    private cleanSymbol(symbol: string): string {
        if (!symbol) return "";
        const s = symbol.toUpperCase();
        if (s.startsWith(".") || s.includes(":")) return s;
        if (s.endsWith(".NS")) return s.replace(".NS", ":NSE");
        return `${s}:NSE`;
    }

    private getInterval(tf: string): string {
        switch (tf) {
            case '1m': return '1min';
            case '5m': return '5min';
            case '15m': return '15min';
            case '1h': return '1h';
            default: return tf;
        }
    }

    /**
     * FALLBACK: Generate simulated candles if API is locked or fails
     */
    private getSimulatedSeries(symbol: string, timeframe: string): Candle[] {
        const s = symbol.toUpperCase();
        let basePrice = 1000;
        if (s === ".NSEI") basePrice = 24850.50;
        else if (s === ".BSESN") basePrice = 81250.75;
        else if (s === ".NSEBANK") basePrice = 52100.00;
        else {
            const stock = SUPPORTED_STOCKS.find(st => s.includes(st.symbol.split(':')[0]));
            basePrice = stock?.basePrice || 1000;
        }

        const candles: Candle[] = [];
        let currPrice = basePrice;
        const now = Math.floor(Date.now() / 1000);
        const interval = this.getIntervalMs(timeframe) / 1000;

        // Generate a random seed for consistent patterns for the same symbol/timeframe?
        // For now, just generate realistic movement
        for (let i = 100; i >= 0; i--) {
            const volatility = 0.005; // 0.5% max per candle for historical
            const change = (Math.random() - 0.48) * volatility * 2; // Slight bullish bias
            const open = currPrice;
            const close = Number((open * (1 + change)).toFixed(2));
            const high = Number((Math.max(open, close) + (Math.random() * (open * 0.002))).toFixed(2));
            const low = Number((Math.min(open, close) - (Math.random() * (open * 0.002))).toFixed(2));

            candles.push({
                time: now - (i * interval),
                open,
                high,
                low,
                close,
                volume: Math.floor(Math.random() * 5000000) + 1000000
            });
            currPrice = close;
        }
        return candles;
    }

    private getIntervalMs(tf: string): number {
        switch (tf) {
            case '1m': return 60000;
            case '5m': return 300000;
            case '15m': return 900000;
            case '1h': return 3600000;
            default: return 60000;
        }
    }

    /**
     * Get a realistic "tick" for the live candle
     */
    public getSimulatedTick(currentPrice: number, volatilityIdx: number = 0.001): number {
        const change = (Math.random() - 0.5) * volatilityIdx * 2;
        return Number((currentPrice * (1 + change)).toFixed(2));
    }

    public async getTimeSeries(symbol: string, timeframe: string, outputsize: number = 100): Promise<Candle[]> {
        const symbolToUse = this.cleanSymbol(symbol);
        if (!symbolToUse) return [];

        const interval = this.getInterval(timeframe);
        const cacheKey = `series-${symbolToUse}-${interval}`;

        const cached = this.cache.get(cacheKey);
        if (cached && Date.now() - cached.timestamp < 300000) return cached.data; // 5m cache

        if (this.inFlight.has(cacheKey)) return this.inFlight.get(cacheKey)!;

        // If locked out or limit reached, return simulation
        if (!this.canRequest()) {
            console.log(`[TwelveData] Resilience active: Simulation for ${symbolToUse}`);
            return this.getSimulatedSeries(symbolToUse, timeframe);
        }

        const requestPromise = (async () => {
            try {
                this.registerRequest();
                const url = `${this.baseUrl}/time_series?symbol=${symbolToUse}&interval=${interval}&outputsize=${outputsize}&apikey=${this.apiKey}`;
                const response = await axios.get(url);
                const data = response.data;

                if (data.status === 'error') {
                    if (data.message.includes('credits')) this.triggerLockout(120000); // 2 min lockout
                    return this.getSimulatedSeries(symbolToUse, timeframe);
                }

                if (data.values && Array.isArray(data.values)) {
                    const candles: Candle[] = data.values.map((v: any) => ({
                        time: Math.floor(new Date(v.datetime).getTime() / 1000),
                        open: parseFloat(v.open),
                        high: parseFloat(v.high),
                        low: parseFloat(v.low),
                        close: parseFloat(v.close),
                        volume: parseInt(v.volume) || 0
                    }));
                    candles.sort((a, b) => a.time - b.time);
                    this.cache.set(cacheKey, { timestamp: Date.now(), data: candles });
                    return candles;
                }
                return this.getSimulatedSeries(symbolToUse, timeframe);
            } catch (error: any) {
                return this.getSimulatedSeries(symbolToUse, timeframe);
            } finally {
                this.inFlight.delete(cacheKey);
            }
        })();

        this.inFlight.set(cacheKey, requestPromise);
        return requestPromise;
    }

    public async getQuote(symbol: string): Promise<Quote | null> {
        const quotes = await this.getBatchQuotes([symbol]);
        return quotes[symbol] || null;
    }

    public async getBatchQuotes(symbols: string[]): Promise<Record<string, Quote>> {
        if (symbols.length === 0) return {};

        const mapping = symbols.map(s => ({ original: s, cleaned: this.cleanSymbol(s) }));
        const cleanSymbols = mapping.map(m => m.cleaned);

        const result: Record<string, Quote> = {};
        const toFetchClean: string[] = [];
        const toFetchOriginal: string[] = [];

        mapping.forEach(m => {
            const cached = this.cache.get(`quote-${m.cleaned}`);
            if (cached && Date.now() - cached.timestamp < 180000) { // 3m cache
                result[m.original] = cached.data;
            } else {
                toFetchClean.push(m.cleaned);
                toFetchOriginal.push(m.original);
            }
        });

        if (toFetchClean.length === 0) return result;

        const cacheKey = `batch-${toFetchClean.sort().join(',')}`;
        if (this.inFlight.has(cacheKey)) return this.inFlight.get(cacheKey)!;

        if (!this.canRequest()) {
            toFetchOriginal.forEach(orig => {
                let base = 1000;
                if (orig === ".NSEI") base = 24850.50;
                else if (orig === ".BSESN") base = 81250.75;
                else if (orig === ".NSEBANK") base = 52100.00;
                else {
                    const stock = SUPPORTED_STOCKS.find(st => orig.includes(st.symbol.split(':')[0]));
                    base = stock?.basePrice || 1000;
                }
                result[orig] = { symbol: orig, price: base, change: 0, change_percent: 0, datetime: new Date().toISOString() };
            });
            return result;
        }

        const requestPromise = (async () => {
            try {
                this.registerRequest();
                const url = `${this.baseUrl}/quote?symbol=${toFetchClean.join(',')}&apikey=${this.apiKey}`;
                const response = await axios.get(url);
                const data = response.data;

                const parseOne = (cleanedSym: string, originalSym: string, val: any) => {
                    if (val.status === 'error') {
                        if (val.message.includes('credits')) this.triggerLockout(120000);

                        // Fallback on error result
                        let base = 1000;
                        if (originalSym === ".NSEI") base = 24850.50;
                        else if (originalSym === ".BSESN") base = 81250.75;
                        else if (originalSym === ".NSEBANK") base = 52100.00;
                        else {
                            const stock = SUPPORTED_STOCKS.find(st => originalSym.includes(st.symbol.split(':')[0]));
                            base = stock?.basePrice || 1000;
                        }
                        const fallback: Quote = { symbol: originalSym, price: base, change: 0, change_percent: (Math.random() * 2) - 1, datetime: new Date().toISOString() };
                        result[originalSym] = fallback;
                        return;
                    }
                    const q: Quote = {
                        symbol: val.symbol,
                        price: parseFloat(val.price || val.close),
                        change: parseFloat(val.change || 0) || 0,
                        change_percent: parseFloat(val.percent_change || 0) || 0,
                        datetime: val.datetime
                    };
                    this.cache.set(`quote-${cleanedSym}`, { timestamp: Date.now(), data: q });
                    result[originalSym] = q;
                };

                if (toFetchClean.length === 1) {
                    parseOne(toFetchClean[0], toFetchOriginal[0], data);
                } else {
                    toFetchClean.forEach((cleaned, idx) => {
                        const val = data[cleaned];
                        if (val) parseOne(cleaned, toFetchOriginal[idx], val);
                    });
                }
                return result;
            } catch (error: any) {
                return result;
            } finally {
                this.inFlight.delete(cacheKey);
            }
        })();

        this.inFlight.set(cacheKey, requestPromise);
        return requestPromise;
    }

    public async getIndices(): Promise<any[]> {
        const cacheKey = `indices-all`;
        const cached = this.cache.get(cacheKey);
        if (cached && Date.now() - cached.timestamp < 300000) return cached.data;

        const symbols = [".NSEI", ".BSESN", ".NSEBANK"];
        const quotes = await this.getBatchQuotes(symbols);

        const items = symbols.map(s => {
            const val = quotes[s];
            if (!val) return null;
            return {
                symbol: s === ".NSEI" ? "Nifty 50" : s === ".BSESN" ? "Sensex" : "BankNifty",
                price: val.price,
                change: val.change,
                changePercent: val.change_percent
            };
        }).filter(Boolean);

        if (items.length > 0) this.cache.set(cacheKey, { timestamp: Date.now(), data: items });
        return items;
    }
}
