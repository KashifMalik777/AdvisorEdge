"use client";

import { useSession } from "next-auth/react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
    ShieldCheck,
    ShieldX,
    User,
    FileText,
    Clock,
    CheckCircle,
    XCircle,
    ExternalLink,
    Users,
    Briefcase
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { timeAgo } from "@/lib/utils";

export default function AdminVerifyPage() {
    const { data: session } = useSession();
    const utils = trpc.useUtils();

    // Advisors Query
    const { data: pendingAdvisors, isLoading: loadingAdvisors } = trpc.advisor.getPendingVerifications.useQuery(undefined);

    // Investors Query
    const { data: pendingInvestors, isLoading: loadingInvestors } = trpc.admin.getPendingKycs.useQuery(undefined);

    const verifyAdvisorMutation = trpc.advisor.verifyAdvisor.useMutation({
        onSuccess: (_, variables) => {
            toast.success(variables.approve ? "Advisor verified!" : "Verification rejected");
            utils.advisor.getPendingVerifications.invalidate();
        },
        onError: (error) => toast.error(error.message || "Action failed"),
    });

    const verifyInvestorMutation = trpc.admin.verifyInvestorKyc.useMutation({
        onSuccess: (_, variables) => {
            toast.success(variables.approve ? "Investor KYC verified!" : "KYC rejected");
            utils.admin.getPendingKycs.invalidate();
        },
        onError: (error) => toast.error(error.message || "Action failed"),
    });

    if (!session || session.user.role !== "ADMIN") {
        return (
            <div className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center px-4">
                <ShieldX className="mb-4 h-12 w-12 text-red-400" />
                <h2 className="text-2xl font-bold">Admin Access Required</h2>
                <p className="mt-2 text-gray-400">You don&apos;t have permission to access this page.</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen pb-12">
            {/* Header */}
            <div className="border-b border-gray-800 bg-gray-950/50">
                <div className="container mx-auto px-4 py-8">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                    >
                        <h1 className="flex items-center gap-2 text-3xl font-bold">
                            <ShieldCheck className="h-8 w-8 text-violet-400" />
                            Admin Verification Center
                        </h1>
                        <p className="mt-2 text-gray-400">
                            Review and approve SEBI certifications and Investor KYC
                        </p>
                    </motion.div>
                </div>
            </div>

            <div className="container mx-auto px-4 py-8">
                {/* Stats */}
                <div className="mb-8 grid gap-4 md:grid-cols-3">
                    <Card className="glass-card">
                        <CardContent className="flex items-center gap-4 p-6">
                            <div className="rounded-xl bg-amber-500/10 p-3">
                                <Clock className="h-6 w-6 text-amber-400" />
                            </div>
                            <div>
                                <p className="text-sm text-gray-400">Pending Advisors</p>
                                <p className="text-2xl font-bold">{pendingAdvisors?.length ?? 0}</p>
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="glass-card">
                        <CardContent className="flex items-center gap-4 p-6">
                            <div className="rounded-xl bg-violet-500/10 p-3">
                                <Users className="h-6 w-6 text-violet-400" />
                            </div>
                            <div>
                                <p className="text-sm text-gray-400">Pending KYC</p>
                                <p className="text-2xl font-bold">{pendingInvestors?.length ?? 0}</p>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <Tabs defaultValue="advisors" className="space-y-6">
                    <TabsList className="bg-gray-900 border border-gray-800">
                        <TabsTrigger value="advisors" className="flex items-center gap-2">
                            <Briefcase className="h-4 w-4" /> Advisors
                        </TabsTrigger>
                        <TabsTrigger value="investors" className="flex items-center gap-2">
                            <Users className="h-4 w-4" /> Investors (KYC)
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="advisors">
                        <Card className="glass-card">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <FileText className="h-5 w-5 text-violet-400" />
                                    Advisor Verifications
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-0">
                                {loadingAdvisors ? (
                                    <div className="p-6 space-y-4">
                                        <Skeleton className="h-10 w-full" />
                                        <Skeleton className="h-10 w-full" />
                                    </div>
                                ) : pendingAdvisors?.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center p-12">
                                        <CheckCircle className="mb-4 h-12 w-12 text-green-400" />
                                        <h3 className="text-lg font-semibold">No Pending Advisors</h3>
                                    </div>
                                ) : (
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="hover:bg-transparent">
                                                <TableHead>Advisor</TableHead>
                                                <TableHead>Certificate</TableHead>
                                                <TableHead>Submitted</TableHead>
                                                <TableHead className="text-right">Actions</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {pendingAdvisors?.map((user) => (
                                                <TableRow key={user.id}>
                                                    <TableCell>
                                                        <div className="flex items-center gap-3">
                                                            <Avatar className="h-8 w-8">
                                                                <AvatarImage src={user.image ?? undefined} />
                                                                <AvatarFallback>{user.name?.[0]?.toUpperCase()}</AvatarFallback>
                                                            </Avatar>
                                                            <div>
                                                                <p className="font-medium">{user.name}</p>
                                                                <p className="text-xs text-gray-400">{user.email}</p>
                                                            </div>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>
                                                        {user.sebiCertUrl && (
                                                            <a href={user.sebiCertUrl} target="_blank" rel="noopener noreferrer" className="text-violet-400 hover:underline flex items-center gap-1">
                                                                View <ExternalLink className="h-3 w-3" />
                                                            </a>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="text-gray-400">{timeAgo(new Date(user.createdAt))}</TableCell>
                                                    <TableCell className="text-right">
                                                        <div className="flex justify-end gap-2">
                                                            <Button size="sm" variant="success" onClick={() => verifyAdvisorMutation.mutate({ userId: user.id, approve: true })}>Verify</Button>
                                                            <Button size="sm" variant="destructive" onClick={() => verifyAdvisorMutation.mutate({ userId: user.id, approve: false })}>Reject</Button>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="investors">
                        <Card className="glass-card">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <ShieldCheck className="h-5 w-5 text-emerald-400" />
                                    Investor KYC Requests
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-0">
                                {loadingInvestors ? (
                                    <div className="p-6 space-y-4">
                                        <Skeleton className="h-10 w-full" />
                                        <Skeleton className="h-10 w-full" />
                                    </div>
                                ) : pendingInvestors?.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center p-12">
                                        <CheckCircle className="mb-4 h-12 w-12 text-green-400" />
                                        <h3 className="text-lg font-semibold">No Pending KYC Requests</h3>
                                    </div>
                                ) : (
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="hover:bg-transparent">
                                                <TableHead>Investor</TableHead>
                                                <TableHead>Documents</TableHead>
                                                <TableHead>Submitted</TableHead>
                                                <TableHead className="text-right">Actions</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {pendingInvestors?.map((user) => (
                                                <TableRow key={user.id}>
                                                    <TableCell>
                                                        <div className="flex items-center gap-3">
                                                            <Avatar className="h-8 w-8">
                                                                <AvatarImage src={user.image ?? undefined} />
                                                                <AvatarFallback>{user.name?.[0]?.toUpperCase()}</AvatarFallback>
                                                            </Avatar>
                                                            <div>
                                                                <p className="font-medium">{user.name}</p>
                                                                <p className="text-xs text-gray-400">{user.email}</p>
                                                            </div>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="flex flex-col gap-1">
                                                            {user.panCardUrl && (
                                                                <a href={user.panCardUrl} target="_blank" rel="noopener noreferrer" className="text-violet-400 hover:underline flex items-center gap-1 text-xs">
                                                                    PAN Card <ExternalLink className="h-3 w-3" />
                                                                </a>
                                                            )}
                                                            {user.aadhaarCardUrl && (
                                                                <a href={user.aadhaarCardUrl} target="_blank" rel="noopener noreferrer" className="text-violet-400 hover:underline flex items-center gap-1 text-xs">
                                                                    Aadhaar <ExternalLink className="h-3 w-3" />
                                                                </a>
                                                            )}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="text-gray-400">{timeAgo(new Date(user.createdAt))}</TableCell>
                                                    <TableCell className="text-right">
                                                        <div className="flex justify-end gap-2">
                                                            <Button size="sm" variant="success" onClick={() => verifyInvestorMutation.mutate({ userId: user.id, approve: true })}>Approve</Button>
                                                            <Button size="sm" variant="destructive" onClick={() => verifyInvestorMutation.mutate({ userId: user.id, approve: false })}>Reject</Button>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
}
