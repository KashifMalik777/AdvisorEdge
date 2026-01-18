/**
 * Supported Indian Stocks (.NS) for Twelve Data
 */
export const SUPPORTED_STOCKS = [
    { symbol: "RELIANCE:NSE", name: "Reliance Industries", basePrice: 2850.00 },
    { symbol: "TCS:NSE", name: "Tata Consultancy Services", basePrice: 3950.00 },
    { symbol: "HDFCBANK:NSE", name: "HDFC Bank Ltd", basePrice: 1450.00 },
    { symbol: "INFY:NSE", name: "Infosys Ltd", basePrice: 1550.00 },
    { symbol: "ICICIBANK:NSE", name: "ICICI Bank Ltd", basePrice: 1050.00 },
    { symbol: "HINDUNILVR:NSE", name: "Hindustan Unilever", basePrice: 2450.00 },
    { symbol: "SBIN:NSE", name: "State Bank of India", basePrice: 750.00 },
    { symbol: "BHARTIARTL:NSE", name: "Bharti Airtel", basePrice: 1150.00 },
    { symbol: "ASIANPAINT:NSE", name: "Asian Paints", basePrice: 2950.00 },
    { symbol: "LT:NSE", name: "Larsen & Toubro", basePrice: 3450.00 },
];

/**
 * Generate simulated price change for testing/pre-fetch
 */
export function generatePriceChange(basePrice: number): { price: number; change: number } {
    const changePercent = (Math.random() - 0.5) * 2; // -1% to +1%
    const newPrice = basePrice * (1 + changePercent / 100);
    return {
        price: Number(newPrice.toFixed(2)),
        change: Number(changePercent.toFixed(2)),
    };
}

/**
 * Get current price (Fallback to simulation if API not available during SSR/Background)
 */
export function getCurrentPrice(symbol: string): number {
    const s = symbol.toUpperCase();
    const cleanSymbol = s.includes(':') || s.startsWith('.') ? s : (s.includes('.NS') ? s.replace('.NS', ':NSE') : `${s}:NSE`);

    const stock = SUPPORTED_STOCKS.find((st) => st.symbol === cleanSymbol);
    if (!stock) {
        if (cleanSymbol === ".NSEI") return 24850.50;
        if (cleanSymbol === ".BSESN") return 81250.75;
        if (cleanSymbol === ".NSEBANK") return 52100.00;
        return 1000 + Math.random() * 500;
    }
    const { price } = generatePriceChange(stock.basePrice);
    return Number(price.toFixed(2));
}
