import { PrismaClient, Style, Direction, TradeStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { Decimal } from "@prisma/client/runtime/library";

const prisma = new PrismaClient();

const NSE_SYMBOLS = [
    "RELIANCE", "TCS", "HDFCBANK", "INFY", "ICICIBANK", "HINDUNILVR", "SBIN",
    "BHARTIARTL", "ITC", "KOTAKBANK", "LT", "AXISBANK", "ASIANPAINT", "MARUTI",
    "SUNPHARMA", "TITAN", "BAJFINANCE", "WIPRO", "ULTRACEMCO", "NESTLEIND",
];

const STYLES: Style[] = ["INTRADAY", "SWING", "POSITIONAL", "OPTIONS"];

const ADVISOR_NAMES = [
    "Rajesh Kumar", "Priya Sharma", "Amit Patel", "Neha Singh", "Vikram Rao",
    "Sunita Gupta", "Arjun Nair", "Deepika Verma", "Karan Mehta", "Anita Joshi",
    "Rohit Agarwal", "Kavita Reddy", "Suresh Iyer", "Meera Kapoor", "Anil Bhat",
    "Pooja Menon", "Sanjay Das", "Ritu Saxena", "Manoj Krishnan", "Swati Banerjee",
];

const BIOS = [
    "15+ years experience in equity markets. Specializing in momentum trading strategies.",
    "Former institutional trader with deep expertise in technical analysis.",
    "CFA charterholder focusing on value-driven swing trades.",
    "Derivatives expert with proven track record in options strategies.",
    "Algorithmic trading background with focus on risk management.",
];

function randomBetween(min: number, max: number): number {
    return Math.random() * (max - min) + min;
}

function randomInt(min: number, max: number): number {
    return Math.floor(randomBetween(min, max + 1));
}

function randomChoice<T>(arr: T[]): T {
    return arr[Math.floor(Math.random() * arr.length)];
}

function generatePastDate(daysAgo: number): Date {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    date.setHours(randomInt(9, 15), randomInt(0, 59), 0, 0);
    return date;
}

async function main() {
    console.log("🌱 Starting seed...");

    // Clear existing data
    await prisma.subscription.deleteMany();
    await prisma.trade.deleteMany();
    await prisma.metric.deleteMany();
    await prisma.advisor.deleteMany();
    await prisma.session.deleteMany();
    await prisma.account.deleteMany();
    await prisma.user.deleteMany();
    await prisma.marketData.deleteMany();

    console.log("🧹 Cleared existing data");

    // Create admin user
    const adminPassword = await bcrypt.hash("admin123", 12);
    const admin = await prisma.user.create({
        data: {
            email: "admin@rahub.com",
            name: "Admin User",
            password: adminPassword,
            role: "ADMIN",
            isVerified: true,
        },
    });
    console.log("👑 Created admin user");

    // Create 20 advisors (5 each style)
    const advisors: { id: string; userId: string }[] = [];

    for (let i = 0; i < 20; i++) {
        const style = STYLES[i % 4];
        const password = await bcrypt.hash("password123", 12);

        const user = await prisma.user.create({
            data: {
                email: `advisor${i + 1}@rahub.com`,
                name: ADVISOR_NAMES[i],
                password,
                role: "ADVISOR",
                isVerified: true,
                sebiCertUrl: `https://example.com/sebi-cert-${i + 1}.pdf`,
            },
        });

        const advisor = await prisma.advisor.create({
            data: {
                userId: user.id,
                tradingStyle: style,
                bio: BIOS[i % 5],
                profilePic: `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`,
                trustScore: randomBetween(4.2, 9.1),
                totalTrades: 0,
                winRate: 0,
                avgROI: 0,
                maxDrawdown: randomBetween(5, 25),
            },
        });

        advisors.push({ id: advisor.id, userId: user.id });
    }
    console.log("👨‍💼 Created 20 advisors");

    // Create 200 trades (distributed across advisors)
    const trades: { id: string; advisorId: string; status: TradeStatus; entryPrice: number; targetPrice: number; stopLoss: number; direction: Direction }[] = [];

    for (let i = 0; i < 200; i++) {
        const advisor = randomChoice(advisors);
        const symbol = randomChoice(NSE_SYMBOLS);
        const direction = randomChoice(["BUY", "SELL"] as Direction[]);

        // Generate realistic prices
        const basePrice = randomBetween(100, 5000);
        const entryPrice = Math.round(basePrice * 100) / 100;

        let targetPrice: number;
        let stopLoss: number;

        if (direction === "BUY") {
            targetPrice = Math.round(entryPrice * (1 + randomBetween(0.02, 0.08)) * 100) / 100;
            stopLoss = Math.round(entryPrice * (1 - randomBetween(0.01, 0.04)) * 100) / 100;
        } else {
            targetPrice = Math.round(entryPrice * (1 - randomBetween(0.02, 0.08)) * 100) / 100;
            stopLoss = Math.round(entryPrice * (1 + randomBetween(0.01, 0.04)) * 100) / 100;
        }

        // 60% win rate, 30% loss, 10% open
        const rand = Math.random();
        let status: TradeStatus;
        let outcomePnl: number | null = null;
        let resolvedAt: Date | null = null;

        const daysAgo = randomInt(1, 60);
        const timestamp = generatePastDate(daysAgo);

        if (rand < 0.1) {
            status = "OPEN";
        } else if (rand < 0.7) {
            status = "HIT_TARGET";
            resolvedAt = new Date(timestamp.getTime() + randomInt(1, 5) * 24 * 60 * 60 * 1000);
            if (direction === "BUY") {
                outcomePnl = (targetPrice - entryPrice) * randomInt(10, 100);
            } else {
                outcomePnl = (entryPrice - targetPrice) * randomInt(10, 100);
            }
        } else {
            status = "HIT_SL";
            resolvedAt = new Date(timestamp.getTime() + randomInt(1, 3) * 24 * 60 * 60 * 1000);
            if (direction === "BUY") {
                outcomePnl = (stopLoss - entryPrice) * randomInt(10, 100);
            } else {
                outcomePnl = (entryPrice - stopLoss) * randomInt(10, 100);
            }
        }

        const trade = await prisma.trade.create({
            data: {
                advisorId: advisor.id,
                symbol,
                direction,
                entryPrice: new Decimal(entryPrice),
                targetPrice: new Decimal(targetPrice),
                stopLoss: new Decimal(stopLoss),
                quantity: randomInt(10, 100),
                notes: rand < 0.5 ? `Technical setup looks promising. ${direction === "BUY" ? "Bullish" : "Bearish"} momentum.` : null,
                status,
                timestamp,
                resolvedAt,
                outcomePnl: outcomePnl !== null ? new Decimal(outcomePnl) : null,
            },
        });

        trades.push({
            id: trade.id,
            advisorId: advisor.id,
            status,
            entryPrice,
            targetPrice,
            stopLoss,
            direction
        });
    }
    console.log("📊 Created 200 trades");

    // Update advisor metrics
    for (const advisor of advisors) {
        const advisorTrades = trades.filter(t => t.advisorId === advisor.id);
        const closedTrades = advisorTrades.filter(t => t.status !== "OPEN");
        const wins = closedTrades.filter(t => t.status === "HIT_TARGET").length;

        const winRate = closedTrades.length > 0 ? (wins / closedTrades.length) * 100 : 0;
        const accuracy = closedTrades.length > 0 ? wins / closedTrades.length : 0;

        // Calculate avg ROI
        let totalROI = 0;
        for (const trade of closedTrades) {
            const roiPercent = trade.status === "HIT_TARGET"
                ? ((trade.targetPrice - trade.entryPrice) / trade.entryPrice) * 100 * (trade.direction === "BUY" ? 1 : -1)
                : ((trade.stopLoss - trade.entryPrice) / trade.entryPrice) * 100 * (trade.direction === "BUY" ? 1 : -1);
            totalROI += Math.abs(roiPercent);
        }
        const avgROI = closedTrades.length > 0 ? totalROI / closedTrades.length : 0;

        const risk = randomBetween(0.1, 0.5);
        const trustScore = Math.round((0.4 * accuracy + 0.35 * (avgROI / 20) + 0.25 * (1 - risk)) * 100) / 10;

        await prisma.advisor.update({
            where: { id: advisor.id },
            data: {
                totalTrades: advisorTrades.length,
                winRate,
                avgROI,
                trustScore: Math.min(trustScore, 10),
            },
        });

        await prisma.metric.create({
            data: {
                advisorId: advisor.id,
                accuracy,
                roi: avgROI,
                risk,
            },
        });
    }
    console.log("📈 Updated advisor metrics");

    // Create 10 investor users
    const investors: { id: string }[] = [];

    for (let i = 0; i < 10; i++) {
        const password = await bcrypt.hash("password123", 12);

        const user = await prisma.user.create({
            data: {
                email: `investor${i + 1}@rahub.com`,
                name: `Investor ${i + 1}`,
                password,
                role: "INVESTOR",
                isVerified: true,
            },
        });

        investors.push({ id: user.id });
    }
    console.log("👤 Created 10 investors");

    // Create 50 subscriptions
    for (let i = 0; i < 50; i++) {
        const investor = randomChoice(investors);
        const advisor = randomChoice(advisors);

        try {
            await prisma.subscription.create({
                data: {
                    investorId: investor.id,
                    advisorId: advisor.id,
                    status: Math.random() > 0.1 ? "ACTIVE" : "CANCELLED",
                    paymentId: `mock_${Date.now()}_${i}`,
                    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
                },
            });
        } catch (e) {
            // Ignore duplicate subscriptions
        }
    }
    console.log("🔔 Created subscriptions");

    // Seed market data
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
    ];

    for (const stock of NSE_STOCKS) {
        const change = (Math.random() - 0.5) * 4;
        const price = Math.round(stock.basePrice * (1 + change / 100) * 100) / 100;

        await prisma.marketData.create({
            data: {
                symbol: stock.symbol,
                name: stock.name,
                price: new Decimal(price),
                change: Math.round(change * 100) / 100,
            },
        });
    }
    console.log("💹 Seeded market data");

    console.log("✅ Seed completed successfully!");
    console.log("\n📝 Login credentials:");
    console.log("  Admin: admin@rahub.com / admin123");
    console.log("  Advisor: advisor1@rahub.com / password123");
    console.log("  Investor: investor1@rahub.com / password123");
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
