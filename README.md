# PS3 RA HUB - Trading Advisory Platform

A full-stack Next.js trading platform connecting verified SEBI-certified advisors with investors.

![Next.js](https://img.shields.io/badge/Next.js-15-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4-38bdf8)
![Prisma](https://img.shields.io/badge/Prisma-5-2D3748)

## Features

### For Investors
- Browse verified trading advisors in the marketplace
- Filter by trading style, trust score, ROI, and risk level
- Subscribe to advisors and receive real-time trade signals
- Copy trades with one click
- Track portfolio and P&L

### For Advisors
- Publish trade signals with entry, target, and stop-loss
- Dashboard with P&L charts and performance metrics
- Trust score based on accuracy, ROI, and risk
- Subscriber management

### For Admins
- SEBI certificate verification workflow
- Approve or reject advisor applications

## Tech Stack

- **Frontend**: Next.js 15, TypeScript, TailwindCSS
- **UI Components**: shadcn/ui, Radix Primitives
- **Backend**: tRPC (end-to-end typesafe APIs)
- **Database**: PostgreSQL with Prisma ORM
- **Auth**: NextAuth.js with credentials provider
- **State**: Zustand
- **Charts**: Recharts
- **Animations**: Framer Motion
- **Icons**: Lucide React
- **Notifications**: Sonner

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL database

### Installation

```bash
# Install dependencies
npm install

# Generate Prisma client
npx prisma generate

# Push schema to database
npx prisma db push

# Seed database with demo data
npx prisma db seed

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Demo Credentials

| Role     | Email                  | Password    |
|----------|------------------------|-------------|
| Admin    | admin@rahub.com        | admin123    |
| Advisor  | advisor1@rahub.com     | password123 |
| Investor | investor1@rahub.com    | password123 |

## Project Structure

```
src/
├── app/                    # Next.js app router pages
│   ├── auth/               # Sign in/up pages
│   ├── advisor/            # Advisor dashboard, profile, publish
│   ├── investor/           # Marketplace, portfolio, subscribe
│   ├── admin/              # Verification dashboard
│   └── leaderboard/        # Top advisors ranking
├── components/
│   ├── ui/                 # shadcn/ui components
│   ├── Navbar.tsx          # Navigation
│   ├── AdvisorCard.tsx     # Marketplace card
│   └── Providers.tsx       # App providers
├── lib/
│   ├── auth.ts             # NextAuth config
│   ├── prisma.ts           # Database client
│   ├── trpc.tsx            # tRPC client
│   ├── metrics.ts          # Trust score calculations
│   └── utils.ts            # Utility functions
├── server/
│   ├── trpc.ts             # tRPC initialization
│   ├── root.ts             # Root router
│   └── routers/            # API routers
├── store/                  # Zustand stores
└── types/                  # TypeScript declarations
```

## Trust Score Formula

```
TRUST_SCORE = 0.4 × accuracy + 0.35 × (roi/20) + 0.25 × (1 - risk)

where:
- accuracy = wins / total_closed_trades
- roi = AVG(outcomePnl / entryPrice × 100)
- risk = normalized standard deviation of returns
```

## API Routes

All tRPC procedures are available at `/api/trpc`:

- `advisor.getAll` - List advisors with filters
- `advisor.getById` - Get advisor profile
- `advisor.getDashboard` - Advisor's own dashboard data
- `trade.publish` - Publish new trade signal
- `trade.copy` - Copy a trade
- `trade.getSignalsFeed` - Get signals from subscribed advisors
- `subscription.subscribe` - Subscribe to advisor
- `subscription.getMySubscriptions` - List subscriptions
- `market.getNSEStocks` - Mock NSE stock prices

## Environment Variables

```env
DATABASE_URL="postgresql://..."
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key"
```

## License

MIT
