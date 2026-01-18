"use client";

import { use } from "react";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
    CreditCard,
    Shield,
    Star,
    TrendingUp,
    Target,
    Check,
    Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { trpc } from "@/lib/trpc";

interface PageProps {
    params: Promise<{ advisorId: string }>;
}

export default function SubscribePage({ params }: PageProps) {
    const { advisorId } = use(params);
    const router = useRouter();
    const { data: session } = useSession();
    const [isLoading, setIsLoading] = useState(false);

    const { data: advisor } = trpc.advisor.getById.useQuery({ id: advisorId });

    const subscribeMutation = trpc.subscription.subscribe.useMutation({
        onSuccess: () => {
            toast.success("Successfully subscribed!");
            router.push("/investor/dashboard/portfolio");
        },
        onError: (error) => {
            toast.error(error.message || "Failed to subscribe");
            setIsLoading(false);
        },
    });

    const handleSubscribe = async () => {
        if (!session) {
            router.push("/auth/signin");
            return;
        }

        setIsLoading(true);
        // Mock payment processing
        await new Promise((resolve) => setTimeout(resolve, 1500));

        subscribeMutation.mutate({
            advisorId,
            paymentId: `mock_payment_${Date.now()}`,
        });
    };

    if (!advisor) {
        return (
            <div className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center px-4">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-500 border-t-transparent" />
            </div>
        );
    }

    return (
        <div className="min-h-screen pb-12">
            <div className="border-b border-gray-800 bg-gradient-to-r from-violet-950/50 to-indigo-950/50">
                <div className="container mx-auto px-4 py-12 text-center">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                    >
                        <h1 className="text-3xl font-bold">Subscribe to Advisor</h1>
                        <p className="mt-2 text-gray-400">
                            Get access to real-time trade signals and copy trades
                        </p>
                    </motion.div>
                </div>
            </div>

            <div className="container mx-auto px-4 py-8">
                <div className="mx-auto max-w-2xl">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                    >
                        {/* Advisor Info */}
                        <Card className="glass-card mb-6">
                            <CardContent className="p-6">
                                <div className="flex items-center gap-4">
                                    <Avatar className="h-16 w-16 border-2 border-violet-500/20">
                                        <AvatarImage src={advisor.profilePic ?? undefined} />
                                        <AvatarFallback className="text-xl">
                                            {advisor.user.name?.[0]?.toUpperCase() ?? "A"}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1">
                                        <h2 className="text-xl font-semibold">{advisor.user.name}</h2>
                                        <div className="mt-1 flex items-center gap-2">
                                            <Badge variant={advisor.tradingStyle.toLowerCase() as any}>
                                                {advisor.tradingStyle}
                                            </Badge>
                                            {advisor.user.isVerified && (
                                                <span className="inline-flex items-center gap-1 text-sm text-green-400">
                                                    <Shield className="h-3 w-3" />
                                                    Verified
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <div className="flex items-center gap-1 text-2xl font-bold">
                                            <Star className="h-5 w-5 text-amber-400" />
                                            {advisor.trustScore.toFixed(1)}
                                        </div>
                                        <div className="text-sm text-gray-400">Trust Score</div>
                                    </div>
                                </div>

                                <Separator className="my-4" />

                                <div className="grid grid-cols-3 gap-4 text-center">
                                    <div>
                                        <Target className="mx-auto h-5 w-5 text-green-400" />
                                        <div className="mt-1 text-lg font-semibold">{advisor.winRate.toFixed(0)}%</div>
                                        <div className="text-xs text-gray-400">Win Rate</div>
                                    </div>
                                    <div>
                                        <TrendingUp className="mx-auto h-5 w-5 text-green-400" />
                                        <div className="mt-1 text-lg font-semibold">+{advisor.avgROI.toFixed(1)}%</div>
                                        <div className="text-xs text-gray-400">Avg ROI</div>
                                    </div>
                                    <div>
                                        <div className="mx-auto text-2xl">📊</div>
                                        <div className="mt-1 text-lg font-semibold">{advisor.totalTrades}</div>
                                        <div className="text-xs text-gray-400">Trades</div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Subscription Plan */}
                        <Card className="glass-card border-violet-500/30 bg-gradient-to-b from-violet-500/5 to-transparent">
                            <CardHeader className="text-center">
                                <CardTitle>Monthly Subscription</CardTitle>
                                <CardDescription>Full access to trade signals</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="mb-6 text-center">
                                    <div className="text-4xl font-bold">
                                        <span className="text-gray-400 text-xl">₹</span>999
                                        <span className="text-lg text-gray-400">/month</span>
                                    </div>
                                    <p className="mt-2 text-sm text-gray-400">Cancel anytime</p>
                                </div>

                                <ul className="mb-6 space-y-3">
                                    {[
                                        "Real-time trade signals",
                                        "Entry, target & stop-loss alerts",
                                        "One-click copy trading",
                                        "Performance analytics",
                                        "Priority support",
                                    ].map((feature) => (
                                        <li key={feature} className="flex items-center gap-2">
                                            <Check className="h-4 w-4 text-green-400" />
                                            <span className="text-gray-300">{feature}</span>
                                        </li>
                                    ))}
                                </ul>

                                <div className="rounded-lg bg-gray-800/50 p-4 mb-4">
                                    <div className="flex items-center gap-2 text-sm text-gray-400">
                                        <Lock className="h-4 w-4" />
                                        <span>Mock payment - No real charge</span>
                                    </div>
                                </div>

                                <Button
                                    className="w-full gap-2"
                                    size="lg"
                                    onClick={handleSubscribe}
                                    disabled={isLoading}
                                >
                                    {isLoading ? (
                                        <>
                                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                                            Processing...
                                        </>
                                    ) : (
                                        <>
                                            <CreditCard className="h-4 w-4" />
                                            Subscribe Now
                                        </>
                                    )}
                                </Button>
                            </CardContent>
                        </Card>
                    </motion.div>
                </div>
            </div>
        </div>
    );
}
