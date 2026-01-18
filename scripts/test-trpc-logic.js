const { createCallerFactory } = require('@trpc/server');
const { PrismaClient } = require('@prisma/client');

// Mock context
const prisma = new PrismaClient();

async function test() {
    try {
        // We need a simplified caller or use the one from trpc.ts
        // Since it's a bit complex to setup the full context with session, 
        // let's just try to call the findMany directly as it would be in the procedure.

        console.log('Testing trade.getAll logic directly...');
        const allSignals = await prisma.trade.findMany({
            where: { status: 'OPEN' },
            include: {
                advisor: {
                    include: {
                        user: {
                            select: { name: true, image: true }
                        }
                    }
                }
            },
            orderBy: { timestamp: "desc" },
            take: 50,
        });

        console.log('trade.getAll results count:', allSignals.length);
        if (allSignals.length > 0) {
            console.log('First signal advisor name:', allSignals[0].advisor.user.name);
        }

        // Test getMyCopied for Investor 1
        const investor1 = await prisma.user.findFirst({ where: { name: { contains: 'Investor 1' } } });
        if (investor1) {
            console.log('Testing trade.getMyCopied for Investor 1:', investor1.id);
            const copiedSignals = await prisma.trade.findMany({
                where: {
                    copiedByUsers: { some: { id: investor1.id } }
                },
                include: {
                    advisor: {
                        include: {
                            user: {
                                select: { name: true, image: true }
                            }
                        }
                    }
                },
                orderBy: { timestamp: "desc" },
            });
            console.log('trade.getMyCopied results count:', copiedSignals.length);
        }

    } catch (error) {
        console.error('Logic test failed:', error);
    } finally {
        await prisma.$disconnect();
    }
}

test();
