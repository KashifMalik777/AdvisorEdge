import { createTRPCRouter } from "./trpc";
import { advisorRouter } from "./routers/advisor";
import { tradeRouter } from "./routers/trade";
import { subscriptionRouter } from "./routers/subscription";
import { userRouter } from "./routers/user";
import { marketRouter } from "./routers/market";
import { orderRouter } from "./routers/order";
import { adminRouter } from "./routers/admin";

export const appRouter = createTRPCRouter({
    advisor: advisorRouter,
    trade: tradeRouter,
    subscription: subscriptionRouter,
    user: userRouter,
    market: marketRouter,
    order: orderRouter,
    admin: adminRouter,
});

export type AppRouter = typeof appRouter;
