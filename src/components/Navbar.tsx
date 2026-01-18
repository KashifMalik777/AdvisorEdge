"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { motion } from "framer-motion";
import {
    LayoutDashboard,
    TrendingUp,
    Users,
    Trophy,
    LogIn,
    LogOut,
    User,
    ChevronDown,
    Briefcase,
    ShieldCheck,
    Compass,
    CandlestickChart,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";


export function Navbar() {
    const { data: session, status } = useSession();

    return (
        <div className="sticky top-0 z-50">

            <motion.nav
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="border-b border-gray-800 bg-gray-950/80 backdrop-blur-xl"
            >
                <div className="container mx-auto flex h-16 items-center justify-between px-4">
                    {/* Logo */}
                    <Link href="/" className="flex items-center gap-2">
                        <ShieldCheck className="h-8 w-8 text-violet-500" />
                        <span className="text-xl font-bold tracking-tight">
                            Advisor<span className="text-violet-400">Edge</span>
                        </span>
                    </Link>

                    {/* Navigation Links */}
                    <div className="hidden items-center gap-1 md:flex">
                        <Link href="/investor/marketplace">
                            <Button variant="ghost" size="sm">
                                <Users className="mr-2 h-4 w-4" />
                                Marketplace
                            </Button>
                        </Link>
                        <Link href="/explore">
                            <Button variant="ghost" size="sm">
                                <Compass className="mr-2 h-4 w-4" />
                                Explore
                            </Button>
                        </Link>
                        <Link href="/leaderboard">
                            <Button variant="ghost" size="sm">
                                <Trophy className="mr-2 h-4 w-4" />
                                Leaderboard
                            </Button>
                        </Link>
                        {session?.user?.role === "INVESTOR" && (
                            <Link href="/trading">
                                <Button variant="ghost" size="sm">
                                    <CandlestickChart className="mr-2 h-4 w-4" />
                                    Trade
                                </Button>
                            </Link>
                        )}
                        {session?.user?.role === "ADVISOR" && (
                            <>
                                <Link href="/advisor/dashboard">
                                    <Button variant="ghost" size="sm">
                                        <LayoutDashboard className="mr-2 h-4 w-4" />
                                        Dashboard
                                    </Button>
                                </Link>
                                <Link href="/advisor/publish-trade">
                                    <Button variant="ghost" size="sm">
                                        <Briefcase className="mr-2 h-4 w-4" />
                                        Publish Trade
                                    </Button>
                                </Link>
                            </>
                        )}
                        {session?.user?.role === "INVESTOR" && (
                            <Link href="/investor/dashboard/portfolio">
                                <Button variant="ghost" size="sm">
                                    <LayoutDashboard className="mr-2 h-4 w-4" />
                                    Portfolio
                                </Button>
                            </Link>
                        )}
                        {session?.user?.role === "ADMIN" && (
                            <Link href="/admin/verify">
                                <Button variant="ghost" size="sm">
                                    <ShieldCheck className="mr-2 h-4 w-4" />
                                    Verify
                                </Button>
                            </Link>
                        )}
                    </div>

                    {/* Auth Section */}
                    <div className="flex items-center gap-3">
                        {status === "loading" ? (
                            <div className="h-8 w-20 animate-pulse rounded-md bg-gray-800" />
                        ) : session ? (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" className="gap-2">
                                        <Avatar className="h-7 w-7">
                                            <AvatarImage src={session.user?.image ?? undefined} />
                                            <AvatarFallback>
                                                {session.user?.name?.[0]?.toUpperCase() ?? "U"}
                                            </AvatarFallback>
                                        </Avatar>
                                        <span className="hidden text-sm md:inline">
                                            {session.user?.name ?? session.user?.email}
                                        </span>
                                        <ChevronDown className="h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-56">
                                    <DropdownMenuLabel>
                                        <div className="flex flex-col">
                                            <span>{session.user?.name}</span>
                                            <span className="text-xs text-gray-400">
                                                {session.user?.email}
                                            </span>
                                        </div>
                                    </DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem asChild>
                                        <Link href="/profile">
                                            <User className="mr-2 h-4 w-4" />
                                            My Profile
                                        </Link>
                                    </DropdownMenuItem>
                                    {session.user?.role === "ADVISOR" && (
                                        <>
                                            <DropdownMenuItem asChild>
                                                <Link href="/advisor/dashboard">
                                                    <LayoutDashboard className="mr-2 h-4 w-4" />
                                                    Dashboard
                                                </Link>
                                            </DropdownMenuItem>
                                            {!session.user?.isVerified && (
                                                <DropdownMenuItem asChild>
                                                    <Link href="/advisor/verify">
                                                        <ShieldCheck className="mr-2 h-4 w-4" />
                                                        Verify Account
                                                    </Link>
                                                </DropdownMenuItem>
                                            )}
                                        </>
                                    )}
                                    {session.user?.role === "INVESTOR" && (
                                        <DropdownMenuItem asChild>
                                            <Link href="/investor/dashboard/portfolio">
                                                <Briefcase className="mr-2 h-4 w-4" />
                                                Portfolio
                                            </Link>
                                        </DropdownMenuItem>
                                    )}
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                        onClick={() => signOut({ callbackUrl: "/" })}
                                        className="text-red-400"
                                    >
                                        <LogOut className="mr-2 h-4 w-4" />
                                        Sign Out
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        ) : (
                            <>
                                <Link href="/auth/signin">
                                    <Button variant="ghost" size="sm">
                                        <LogIn className="mr-2 h-4 w-4" />
                                        Sign In
                                    </Button>
                                </Link>
                                <Link href="/auth/signup">
                                    <Button size="sm">Get Started</Button>
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </motion.nav>
        </div>
    );
}
