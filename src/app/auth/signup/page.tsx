"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Mail, Lock, User, TrendingUp, ArrowRight, Briefcase, LineChart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";

export default function SignUpPage() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState<"INVESTOR" | "ADVISOR">("INVESTOR");
    const [tradingStyle, setTradingStyle] = useState<string>("");

    const registerMutation = trpc.user.register.useMutation({
        onSuccess: () => {
            toast.success("Account created successfully! Please sign in.");
            router.push("/auth/signin");
        },
        onError: (error) => {
            toast.error(error.message || "Failed to create account");
            setIsLoading(false);
        },
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        if (role === "ADVISOR" && !tradingStyle) {
            toast.error("Please select your trading style");
            setIsLoading(false);
            return;
        }

        registerMutation.mutate({
            name,
            email,
            password,
            role,
            tradingStyle: role === "ADVISOR" ? tradingStyle as "INTRADAY" | "SWING" | "POSITIONAL" | "OPTIONS" : undefined,
        });
    };

    return (
        <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
            {/* Background decoration */}
            <div className="absolute inset-0 -z-10 overflow-hidden">
                <div className="absolute left-1/2 top-0 h-[600px] w-[600px] -translate-x-1/2 rounded-full bg-violet-600/10 blur-3xl" />
                <div className="absolute bottom-0 right-0 h-[400px] w-[400px] rounded-full bg-indigo-600/10 blur-3xl" />
            </div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="w-full max-w-md"
            >
                <Card className="glass-card">
                    <CardHeader className="space-y-1 text-center">
                        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600">
                            <TrendingUp className="h-6 w-6 text-white" />
                        </div>
                        <CardTitle className="text-2xl font-bold">Create Account</CardTitle>
                        <CardDescription>
                            Join the premier trading advisory platform
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            {/* Role Selection */}
                            <div className="space-y-2">
                                <Label>I want to join as</Label>
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setRole("INVESTOR")}
                                        className={`flex flex-col items-center gap-2 rounded-lg border p-4 transition-all ${role === "INVESTOR"
                                                ? "border-violet-500 bg-violet-500/10"
                                                : "border-gray-700 hover:border-gray-600"
                                            }`}
                                    >
                                        <Briefcase className={`h-6 w-6 ${role === "INVESTOR" ? "text-violet-400" : "text-gray-400"}`} />
                                        <span className={`text-sm font-medium ${role === "INVESTOR" ? "text-violet-400" : "text-gray-300"}`}>
                                            Investor
                                        </span>
                                        <span className="text-xs text-gray-500">
                                            Follow & copy trades
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setRole("ADVISOR")}
                                        className={`flex flex-col items-center gap-2 rounded-lg border p-4 transition-all ${role === "ADVISOR"
                                                ? "border-violet-500 bg-violet-500/10"
                                                : "border-gray-700 hover:border-gray-600"
                                            }`}
                                    >
                                        <LineChart className={`h-6 w-6 ${role === "ADVISOR" ? "text-violet-400" : "text-gray-400"}`} />
                                        <span className={`text-sm font-medium ${role === "ADVISOR" ? "text-violet-400" : "text-gray-300"}`}>
                                            Advisor
                                        </span>
                                        <span className="text-xs text-gray-500">
                                            Share trade signals
                                        </span>
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="name">Full Name</Label>
                                <div className="relative">
                                    <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                                    <Input
                                        id="name"
                                        type="text"
                                        placeholder="John Doe"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        className="pl-10"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="email">Email</Label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                                    <Input
                                        id="email"
                                        type="email"
                                        placeholder="you@example.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="pl-10"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="password">Password</Label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                                    <Input
                                        id="password"
                                        type="password"
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="pl-10"
                                        minLength={6}
                                        required
                                    />
                                </div>
                            </div>

                            {role === "ADVISOR" && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: "auto" }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="space-y-2"
                                >
                                    <Label>Trading Style</Label>
                                    <Select value={tradingStyle} onValueChange={setTradingStyle}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select your trading style" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="INTRADAY">Intraday Trading</SelectItem>
                                            <SelectItem value="SWING">Swing Trading</SelectItem>
                                            <SelectItem value="POSITIONAL">Positional Trading</SelectItem>
                                            <SelectItem value="OPTIONS">Options Trading</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </motion.div>
                            )}

                            <Button type="submit" className="w-full" disabled={isLoading}>
                                {isLoading ? (
                                    <span className="flex items-center gap-2">
                                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                                        Creating account...
                                    </span>
                                ) : (
                                    <span className="flex items-center gap-2">
                                        Create Account
                                        <ArrowRight className="h-4 w-4" />
                                    </span>
                                )}
                            </Button>
                        </form>
                    </CardContent>
                    <CardFooter className="flex flex-col gap-4">
                        <div className="text-center text-sm text-gray-400">
                            Already have an account?{" "}
                            <Link href="/auth/signin" className="text-violet-400 hover:underline">
                                Sign in
                            </Link>
                        </div>
                    </CardFooter>
                </Card>

                {role === "ADVISOR" && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="mt-4 rounded-lg border border-amber-500/20 bg-amber-500/10 p-4 text-center text-sm text-amber-400"
                    >
                        <p>
                            Advisor accounts require SEBI certification verification before
                            publishing trades.
                        </p>
                    </motion.div>
                )}
            </motion.div>
        </div>
    );
}
