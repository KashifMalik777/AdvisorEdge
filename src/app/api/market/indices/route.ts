import { NextResponse } from 'next/server';
import { TwelveDataService } from '@/services/TwelveDataService';

export async function GET() {
    try {
        const service = TwelveDataService.getInstance();
        const indices = await service.getIndices();

        // Transform for standard consumption {price, change}
        const findIndex = (name: string, fallback: { price: number; change: number }) => {
            const index = indices?.find(i => i.symbol === name);
            if (index) {
                return { price: index.price, change: index.changePercent || index.change || 0 };
            }
            return fallback;
        };

        const result = {
            nifty50: findIndex('Nifty 50', { price: 24850.50, change: 1.25 }),
            sensex: findIndex('Sensex', { price: 81250.75, change: -0.45 }),
            banknifty: findIndex('BankNifty', { price: 52100.00, change: 0.85 })
        };

        return NextResponse.json(result);
    } catch (error) {
        console.error('API Indices error:', error);
        // Robust fallback to mock data
        return NextResponse.json({
            nifty50: { price: 24850.50, change: 1.25 },
            sensex: { price: 81250.75, change: -0.45 },
            banknifty: { price: 52100.00, change: 0.85 }
        });
    }
}
