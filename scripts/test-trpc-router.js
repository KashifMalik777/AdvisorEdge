const { appRouter } = require('../src/server/root');
const { createCallerFactory } = require('@trpc/server');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testRouter() {
    try {
        console.log('Testing appRouter directly...');
        const createCaller = createCallerFactory(appRouter);
        const caller = createCaller({
            prisma,
            session: { user: { id: 'test', role: 'ADVISOR' } },
        });

        console.log('Calling trade.test...');
        const testResult = await caller.trade.test();
        console.log('trade.test result:', testResult);

        console.log('Calling trade.getAll...');
        const allResult = await caller.trade.getAll();
        console.log('trade.getAll found:', allResult.length);

    } catch (error) {
        console.error('Router test failed:', error);
    } finally {
        await prisma.$disconnect();
    }
}

testRouter();
