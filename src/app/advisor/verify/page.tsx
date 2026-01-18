"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Upload, FileText, Shield, Clock, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";

export default function AdvisorVerifyPage() {
    const router = useRouter();
    const { data: session } = useSession();
    const [isLoading, setIsLoading] = useState(false);
    const [certUrl, setCertUrl] = useState("");

    const submitMutation = trpc.advisor.submitVerification.useMutation({
        onSuccess: () => {
            toast.success("Verification submitted! Our team will review your certificate.");
            router.push("/advisor/dashboard");
        },
        onError: (error) => {
            toast.error(error.message || "Failed to submit verification");
            setIsLoading(false);
        },
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        if (!certUrl) {
            toast.error("Please provide a certificate URL");
            setIsLoading(false);
            return;
        }

        submitMutation.mutate({ sebiCertUrl: certUrl });
    };

    if (!session || session.user.role !== "ADVISOR") {
        return (
            <div className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center px-4">
                <AlertTriangle className="mb-4 h-12 w-12 text-amber-400" />
                <h2 className="text-2xl font-bold">Advisor Access Required</h2>
                <p className="mt-2 text-gray-400">Only advisor accounts can access this page.</p>
            </div>
        );
    }

    if (session.user.isVerified) {
        return (
            <div className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center px-4">
                <Shield className="mb-4 h-12 w-12 text-green-400" />
                <h2 className="text-2xl font-bold">Already Verified</h2>
                <p className="mt-2 text-gray-400">Your account has been verified. You can now publish trades.</p>
                <Button className="mt-4" onClick={() => router.push("/advisor/dashboard")}>
                    Go to Dashboard
                </Button>
            </div>
        );
    }

    return (
        <div className="min-h-screen pb-12">
            <div className="border-b border-gray-800 bg-gray-950/50">
                <div className="container mx-auto px-4 py-8">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                    >
                        <h1 className="flex items-center gap-2 text-3xl font-bold">
                            <Shield className="h-8 w-8 text-violet-400" />
                            SEBI Verification
                        </h1>
                        <p className="mt-2 text-gray-400">
                            Submit your SEBI Research Analyst certificate for verification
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
                        {/* Info Card */}
                        <Card className="mb-6 border-amber-500/20 bg-amber-500/5">
                            <CardContent className="flex items-start gap-4 p-6">
                                <div className="rounded-full bg-amber-500/10 p-2">
                                    <AlertTriangle className="h-5 w-5 text-amber-400" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-amber-400">Verification Required</h3>
                                    <p className="mt-1 text-sm text-gray-400">
                                        You must be a SEBI-registered Research Analyst to publish trade signals on AdvisorEdge.
                                        Please upload your valid SEBI RA certificate for verification.
                                    </p>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Upload Form */}
                        <Card className="glass-card">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Upload className="h-5 w-5 text-violet-400" />
                                    Submit Certificate
                                </CardTitle>
                                <CardDescription>
                                    Provide a URL to your SEBI Research Analyst certificate
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <form onSubmit={handleSubmit} className="space-y-6">
                                    <div className="space-y-2">
                                        <Label htmlFor="certUrl">Certificate URL</Label>
                                        <Input
                                            id="certUrl"
                                            type="url"
                                            value={certUrl}
                                            onChange={(e) => setCertUrl(e.target.value)}
                                            placeholder="https://example.com/your-sebi-certificate.pdf"
                                            required
                                        />
                                        <p className="text-xs text-gray-500">
                                            Upload your certificate to a file hosting service (Google Drive, Dropbox, etc.)
                                            and paste the public link here.
                                        </p>
                                    </div>

                                    <Button type="submit" className="w-full" disabled={isLoading}>
                                        {isLoading ? (
                                            <span className="flex items-center gap-2">
                                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                                                Submitting...
                                            </span>
                                        ) : (
                                            <span className="flex items-center gap-2">
                                                <FileText className="h-4 w-4" />
                                                Submit for Verification
                                            </span>
                                        )}
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>

                        {/* Process Info */}
                        <Card className="mt-6 glass-card">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Clock className="h-5 w-5 text-violet-400" />
                                    Verification Process
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <ol className="space-y-4">
                                    {[
                                        "Submit your SEBI RA certificate URL",
                                        "Our team reviews your certificate (24-48 hours)",
                                        "Upon approval, you can start publishing trades",
                                        "Your profile will display a verified badge",
                                    ].map((step, index) => (
                                        <li key={index} className="flex items-start gap-3">
                                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-500/10 text-sm font-medium text-violet-400">
                                                {index + 1}
                                            </span>
                                            <span className="text-gray-300">{step}</span>
                                        </li>
                                    ))}
                                </ol>
                            </CardContent>
                        </Card>
                    </motion.div>
                </div>
            </div>
        </div>
    );
}
