const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    try {
        const totalTrades = await prisma.trade.count();
        const openTradesWithRelations = await prisma.trade.findMany({
            where: { status: 'OPEN' },
            include: {
                advisor: {
                    include: {
                        user: true
                    }
                }
            }
        });

        const investor1 = await prisma.user.findFirst({
            where: { name: { contains: 'Investor 1' } }
        });

        if (investor1) {
            console.log('Found Investor 1:', investor1.id);
            const copiedByInvestor1 = await prisma.trade.count({
                where: {
                    copiedByUsers: { some: { id: investor1.id } }
                }
            });
            console.log('Trades copied by Investor 1:', copiedByInvestor1);
        } else {
            console.log('Investor 1 not found in database');
        }

        const openTrades = await prisma.trade.count({ where: { status: 'OPEN' } });
        console.log('Open trades count:', openTrades);

        if (totalTrades === 0) {
            console.log('\n[WARNING] Database appears to be empty. Seed might need to be run.');
        }
    } catch (error) {
        console.error('Error during diagnostics:', error);
    } finally {
        await prisma.$disconnect();
    }
}

main();
