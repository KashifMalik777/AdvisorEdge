"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Search, Filter, SlidersHorizontal, X, LayoutGrid, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AdvisorCard } from "@/components/AdvisorCard";
import { CompareDialog } from "@/components/CompareDialog";
import { useCompareStore } from "@/store";
import { trpc } from "@/lib/trpc";

export default function MarketplacePage() {
    const [search, setSearch] = useState("");
    const [style, setStyle] = useState<string>("");
    const [minTrustScore, setMinTrustScore] = useState<string>("");
    const [minROI, setMinROI] = useState<string>("");
    const [riskLevel, setRiskLevel] = useState<string>("");
    const [showFilters, setShowFilters] = useState(false);
    const [isCompareOpen, setIsCompareOpen] = useState(false);

    const { compareList, clearCompare } = useCompareStore();

    const { data, isLoading, error } = trpc.advisor.getAll.useQuery({
        search: search || undefined,
        style: (style as "INTRADAY" | "SWING" | "POSITIONAL" | "OPTIONS") || undefined,
        minTrustScore: minTrustScore ? parseFloat(minTrustScore) : undefined,
        minROI: minROI ? parseFloat(minROI) : undefined,
        riskLevel: (riskLevel as "Low" | "Medium" | "High") || undefined,
        limit: 20,
    });

    const clearFilters = () => {
        setStyle("");
        setMinTrustScore("");
        setMinROI("");
        setRiskLevel("");
        setSearch("");
    };

    const hasActiveFilters = style || minTrustScore || minROI || riskLevel;

    return (
        <div className="min-h-screen">
            {/* Header */}
            <div className="border-b border-gray-800 bg-gray-950/50 backdrop-blur-sm">
                <div className="container mx-auto px-4 py-8">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mb-6"
                    >
                        <h1 className="text-3xl font-bold">Advisor Marketplace</h1>
                        <p className="mt-2 text-gray-400">
                            Browse verified trading advisors and find the perfect match for your investment goals
                        </p>
                    </motion.div>

                    {/* Search and Filter Bar */}
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                        <div className="relative flex-1 max-w-md">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                            <Input
                                placeholder="Search advisors..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                variant={showFilters ? "default" : "outline"}
                                onClick={() => setShowFilters(!showFilters)}
                                className="gap-2"
                            >
                                <SlidersHorizontal className="h-4 w-4" />
                                Filters
                                {hasActiveFilters && (
                                    <Badge variant="secondary" className="ml-1">
                                        Active
                                    </Badge>
                                )}
                            </Button>
                            {hasActiveFilters && (
                                <Button variant="ghost" size="sm" onClick={clearFilters}>
                                    <X className="mr-1 h-4 w-4" />
                                    Clear
                                </Button>
                            )}
                        </div>
                    </div>

                    {/* Expanded Filters */}
                    {showFilters && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-4 grid gap-4 md:grid-cols-4"
                        >
                            <div>
                                <label className="mb-2 block text-sm text-gray-400">Trading Style</label>
                                <Select value={style} onValueChange={setStyle}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="All styles" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Styles</SelectItem>
                                        <SelectItem value="INTRADAY">Intraday</SelectItem>
                                        <SelectItem value="SWING">Swing</SelectItem>
                                        <SelectItem value="POSITIONAL">Positional</SelectItem>
                                        <SelectItem value="OPTIONS">Options</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <label className="mb-2 block text-sm text-gray-400">Min Trust Score</label>
                                <Select value={minTrustScore} onValueChange={setMinTrustScore}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Any score" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="any">Any Score</SelectItem>
                                        <SelectItem value="5">5+ Score</SelectItem>
                                        <SelectItem value="6">6+ Score</SelectItem>
                                        <SelectItem value="7">7+ Score</SelectItem>
                                        <SelectItem value="8">8+ Score</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <label className="mb-2 block text-sm text-gray-400">Min ROI</label>
                                <Select value={minROI} onValueChange={setMinROI}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Any ROI" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="any">Any ROI</SelectItem>
                                        <SelectItem value="5">5%+ ROI</SelectItem>
                                        <SelectItem value="10">10%+ ROI</SelectItem>
                                        <SelectItem value="15">15%+ ROI</SelectItem>
                                        <SelectItem value="20">20%+ ROI</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <label className="mb-2 block text-sm text-gray-400">Risk Level</label>
                                <Select value={riskLevel} onValueChange={setRiskLevel}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Any risk" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="any">Any Risk</SelectItem>
                                        <SelectItem value="Low">Low Risk</SelectItem>
                                        <SelectItem value="Medium">Medium Risk</SelectItem>
                                        <SelectItem value="High">High Risk</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </motion.div>
                    )}
                </div>
            </div>

            {/* Compare Bar */}
            {compareList.length > 0 && (
                <motion.div
                    initial={{ y: 100, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="fixed bottom-0 left-0 right-0 z-50 border-t border-gray-800 bg-gray-900/95 backdrop-blur-sm"
                >
                    <div className="container mx-auto flex items-center justify-between px-4 py-4">
                        <div className="flex items-center gap-2">
                            <Badge variant="secondary">{compareList.length} selected</Badge>
                            <span className="text-sm text-gray-400">
                                Select up to 5 advisors to compare
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button variant="ghost" size="sm" onClick={clearCompare}>
                                Clear All
                            </Button>
                            <Button
                                disabled={compareList.length < 2}
                                onClick={() => setIsCompareOpen(true)}
                            >
                                Compare Advisors
                            </Button>
                        </div>
                    </div>
                </motion.div>
            )}

            <CompareDialog
                open={isCompareOpen}
                onOpenChange={setIsCompareOpen}
            />

            {/* Advisors Grid */}
            <div className="container mx-auto px-4 py-8 pb-24">
                {isLoading ? (
                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {Array.from({ length: 8 }).map((_, i) => (
                            <Card key={i} className="glass-card">
                                <CardContent className="p-6">
                                    <div className="mb-4 flex items-center gap-3">
                                        <Skeleton className="h-12 w-12 rounded-full" />
                                        <div className="space-y-2">
                                            <Skeleton className="h-4 w-24" />
                                            <Skeleton className="h-4 w-16" />
                                        </div>
                                    </div>
                                    <Skeleton className="mb-4 h-2 w-full" />
                                    <div className="grid grid-cols-2 gap-4">
                                        <Skeleton className="h-16 rounded-lg" />
                                        <Skeleton className="h-16 rounded-lg" />
                                    </div>
                                    <Skeleton className="mt-4 h-10 w-full rounded-lg" />
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                ) : error ? (
                    <div className="flex flex-col items-center justify-center py-20">
                        <p className="text-gray-400">Failed to load advisors</p>
                        <Button variant="outline" className="mt-4" onClick={() => window.location.reload()}>
                            Retry
                        </Button>
                    </div>
                ) : data?.advisors.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20">
                        <Filter className="mb-4 h-12 w-12 text-gray-600" />
                        <h3 className="text-xl font-semibold">No advisors found</h3>
                        <p className="mt-2 text-gray-400">
                            Try adjusting your filters or search query
                        </p>
                        {hasActiveFilters && (
                            <Button variant="outline" className="mt-4" onClick={clearFilters}>
                                Clear Filters
                            </Button>
                        )}
                    </div>
                ) : (
                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {data?.advisors.map((advisor) => (
                            <AdvisorCard key={advisor.id} advisor={advisor} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
