"use client";

import { motion } from "framer-motion";
import {
    User,
    Mail,
    Phone,
    Calendar,
    Shield,
    Users,
    Plus,
    Trash2,
    Bell,
    Star,
    Settings,
    ArrowUpRight,
    ArrowDownLeft,
    X,
    Briefcase,
    CheckCircle,
    AlertTriangle,
    Clock
} from "lucide-react";
import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTradeStore, Nominee, StockData } from "@/store/trade-store";
import { toast } from "sonner";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogDescription
} from "@/components/ui/dialog";
import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";

export default function ProfilePage() {
    const { data: session } = useSession();
    const { updateProfile, nominees, upsertNominee, removeNominee, watchlist, toggleWatchlist, marketData } = useTradeStore();
    const utils = trpc.useUtils();

    const [isEditing, setIsEditing] = useState(false);
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [showKycModal, setShowKycModal] = useState(false);

    // KYC Form State
    const [kycForm, setKycForm] = useState({ panUrl: "", aadhaarUrl: "" });

    // Fetch Profile via TRPC
    const { data: userProfile, isLoading } = trpc.user.getProfile.useQuery(undefined);

    const updateProfileMutation = trpc.user.updateProfile.useMutation({
        onSuccess: () => {
            toast.success("Profile updated!");
            setIsEditing(false);
            utils.user.getProfile.invalidate();
        },
        onError: (err) => toast.error(err.message)
    });

    const submitKycMutation = trpc.user.submitKyc.useMutation({
        onSuccess: () => {
            toast.success("KYC Submitted for verification!");
            setShowKycModal(false);
            utils.user.getProfile.invalidate();
        },
        onError: (err) => toast.error(err.message)
    });

    // Local form state for modifications
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        mobile: "",
        dob: "",
    });

    useEffect(() => {
        if (userProfile) {
            setFormData({
                name: userProfile.name || "",
                email: userProfile.email || "",
                mobile: "", // Placeholder as valid schema field missing
                dob: "",    // Placeholder
            });
        }
    }, [userProfile]);

    const handleProfileSave = () => {
        updateProfileMutation.mutate({
            name: formData.name,
            // image: ... TODO
        });
    };

    const handleKycSubmit = () => {
        if (!kycForm.panUrl || !kycForm.aadhaarUrl) {
            toast.error("Please provide both document links");
            return;
        }
        submitKycMutation.mutate({
            panCardUrl: kycForm.panUrl,
            aadhaarCardUrl: kycForm.aadhaarUrl,
        });
    };

    const handleAddNominee = () => {
        if (nominees.length >= 3) {
            toast.error("Maximum 3 nominees allowed");
            return;
        }
        upsertNominee({
            id: Math.random().toString(36).substr(2, 9),
            name: "New Nominee",
            relation: "Spouse",
            dob: "1995-01-01",
            allocation: 0
        });
    };

    const userRole = session?.user?.role || "INVESTOR";
    const roleColor = userRole === "ADVISOR" ? "text-blue-500" : userRole === "ADMIN" ? "text-red-500" : "text-violet-500";
    const bgGradient = userRole === "ADVISOR" ? "bg-blue-600" : userRole === "ADMIN" ? "bg-red-600" : "bg-violet-600";

    // Status Logic
    // @ts-ignore - kycStatus might be missing in type defs until regen
    const kycStatus = userProfile?.kycStatus || "NOT_SUBMITTED";

    return (
        <div className="container mx-auto px-4 py-8 space-y-8 pb-20">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                        <User className={`h-8 w-8 ${roleColor}`} />
                        {userRole.charAt(0).toUpperCase() + userRole.slice(1).toLowerCase()} Profile
                    </h1>
                    <p className="text-gray-400">Manage your {userRole.toLowerCase()} account details and preferences</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" className="border-gray-800 bg-gray-950/50 hover:bg-gray-900">
                        <Settings className="mr-2 h-4 w-4" />
                        Settings
                    </Button>
                    {userRole === "INVESTOR" && (
                        <Dialog open={showKycModal} onOpenChange={setShowKycModal}>
                            <DialogTrigger asChild>
                                <Button
                                    variant="outline"
                                    className={`border-gray-800 bg-gray-950/50 hover:bg-gray-900 ${kycStatus === "VERIFIED" ? "text-emerald-400 border-emerald-500/20" : ""}`}
                                >
                                    {kycStatus === "VERIFIED" ? <CheckCircle className="mr-2 h-4 w-4" /> :
                                        kycStatus === "PENDING" ? <Clock className="mr-2 h-4 w-4" /> :
                                            <Shield className="mr-2 h-4 w-4" />}
                                    {kycStatus === "VERIFIED" ? "Verified" : kycStatus === "PENDING" ? "Pending" : "Verify KYC"}
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="bg-gray-950 border-gray-800 text-white">
                                <DialogHeader>
                                    <DialogTitle>KYC Verification</DialogTitle>
                                    <DialogDescription>Submit your official documents for identity verification.</DialogDescription>
                                </DialogHeader>

                                <div className="space-y-4 py-4">
                                    {kycStatus === "VERIFIED" ? (
                                        <div className="flex flex-col items-center justify-center p-6 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                                            <CheckCircle className="h-12 w-12 text-emerald-400 mb-2" />
                                            <h3 className="text-lg font-bold text-emerald-400">Identity Verified</h3>
                                            <p className="text-sm text-gray-400 text-center mt-1">Your account is fully verified and compliant.</p>
                                        </div>
                                    ) : kycStatus === "PENDING" ? (
                                        <div className="flex flex-col items-center justify-center p-6 bg-amber-500/10 rounded-xl border border-amber-500/20">
                                            <Clock className="h-12 w-12 text-amber-400 mb-2" />
                                            <h3 className="text-lg font-bold text-amber-400">Verification Pending</h3>
                                            <p className="text-sm text-gray-400 text-center mt-1">Your documents are under review by our compliance team.</p>
                                        </div>
                                    ) : (
                                        <>
                                            <div className="space-y-2">
                                                <label className="text-xs text-gray-500 uppercase font-bold">PAN Card URL</label>
                                                <Input
                                                    placeholder="https://..."
                                                    className="bg-gray-900 border-gray-800"
                                                    value={kycForm.panUrl}
                                                    onChange={(e) => setKycForm({ ...kycForm, panUrl: e.target.value })}
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-xs text-gray-500 uppercase font-bold">Aadhaar Card URL</label>
                                                <Input
                                                    placeholder="https://..."
                                                    className="bg-gray-900 border-gray-800"
                                                    value={kycForm.aadhaarUrl}
                                                    onChange={(e) => setKycForm({ ...kycForm, aadhaarUrl: e.target.value })}
                                                />
                                            </div>
                                            {kycStatus === "REJECTED" && (
                                                <div className="bg-rose-500/10 border border-rose-500/20 p-3 rounded-lg flex items-center gap-3">
                                                    <AlertTriangle className="h-5 w-5 text-rose-400" />
                                                    <p className="text-xs text-rose-300">Previous submission was rejected. Please upload valid clear documents.</p>
                                                </div>
                                            )}
                                        </>
                                    )}
                                </div>

                                {kycStatus !== "VERIFIED" && kycStatus !== "PENDING" && (
                                    <Button
                                        className="w-full bg-violet-600 hover:bg-violet-700"
                                        onClick={handleKycSubmit}
                                        disabled={submitKycMutation.isPending}
                                    >
                                        {submitKycMutation.isPending ? "Submitting..." : "Submit for Verification"}
                                    </Button>
                                )}
                            </DialogContent>
                        </Dialog>
                    )}
                </div>
            </div>

            <div className={`grid grid-cols-1 ${userRole === "INVESTOR" ? "lg:grid-cols-3" : "lg:grid-cols-2"} gap-8`}>
                <div className={`${userRole === "INVESTOR" ? "lg:col-span-2" : "col-span-full"} space-y-8`}>
                    {/* Identity Info */}
                    <Card className="glass-card bg-gray-900/40 border-gray-800">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle>Personal Details</CardTitle>
                                <CardDescription>Primary account holder information</CardDescription>
                            </div>
                            <Button
                                variant={isEditing ? "default" : "outline"}
                                size="sm"
                                onClick={() => isEditing ? handleProfileSave() : setIsEditing(true)}
                                className={isEditing ? `${bgGradient} hover:opacity-90` : "border-gray-800"}
                            >
                                {isEditing ? "Save Changes" : "Edit Profile"}
                            </Button>
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-gray-500 uppercase flex items-center gap-2">
                                    <User className="h-3 w-3" /> Full Name
                                </label>
                                <Input
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    disabled={!isEditing}
                                    className="bg-gray-950 border-gray-800 disabled:opacity-70"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-gray-500 uppercase flex items-center gap-2">
                                    <Mail className="h-3 w-3" /> Email Address
                                </label>
                                <Input
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    disabled={true}
                                    className="bg-gray-950 border-gray-800 disabled:opacity-50"
                                />
                            </div>
                            {/* Note: Mobile and DOB are not in schema yet, so keeping them UI-only or mock logic if needed */}
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-gray-500 uppercase flex items-center gap-2">
                                    <Phone className="h-3 w-3" /> Mobile Number
                                </label>
                                <Input
                                    value={formData.mobile}
                                    onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                                    disabled={!isEditing}
                                    placeholder="+91"
                                    className="bg-gray-950 border-gray-800 disabled:opacity-70"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-gray-500 uppercase flex items-center gap-2">
                                    <Calendar className="h-3 w-3" /> Date of Birth
                                </label>
                                <Input
                                    type="date"
                                    value={formData.dob}
                                    onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                                    disabled={!isEditing}
                                    className="bg-gray-950 border-gray-800 disabled:opacity-70"
                                />
                            </div>
                            {userRole === "ADVISOR" && (
                                <div className="space-y-2 md:col-span-2">
                                    <label className="text-xs font-bold text-gray-500 uppercase flex items-center gap-2">
                                        <Briefcase className="h-3 w-3" /> Bio / Expertise
                                    </label>
                                    <Input
                                        placeholder="Describe your trading style..."
                                        disabled={!isEditing}
                                        className="bg-gray-950 border-gray-800 disabled:opacity-70"
                                    />
                                </div>
                            )}
                            <div className="md:col-span-2 pt-4">
                                <Button variant="ghost" className={`${roleColor} hover:underline p-0 text-sm h-auto`} onClick={() => setShowPasswordModal(true)}>
                                    Change Login Password
                                </Button>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Nominees section - Only for Investors */}
                    {userRole === "INVESTOR" && (
                        <Card className="glass-card bg-gray-900/40 border-gray-800">
                            <CardHeader className="flex flex-row items-center justify-between">
                                <div>
                                    <CardTitle className="flex items-center gap-2">
                                        <Users className="h-5 w-5 text-violet-400" />
                                        Nominee Details
                                    </CardTitle>
                                    <CardDescription>Up to 3 nominees can be added to your account</CardDescription>
                                </div>
                                <div className="flex gap-2">
                                    <Button variant="outline" size="sm" className="border-gray-800" onClick={handleAddNominee}>
                                        <Plus className="h-4 w-4 mr-1" /> Add
                                    </Button>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {nominees.length > 0 ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {nominees.map((nominee, idx) => (
                                            <Card key={nominee.id || idx} className="bg-gray-950/50 border-gray-800 relative group overflow-hidden">
                                                <div className="absolute top-2 right-2 flex gap-1 z-10">
                                                    <Button
                                                        size="icon"
                                                        variant="ghost"
                                                        className="h-8 w-8 text-rose-500 hover:bg-rose-500/10"
                                                        onClick={() => removeNominee(nominee.id)}
                                                    >
                                                        <Trash2 className="h-3 w-3" />
                                                    </Button>
                                                </div>
                                                <CardContent className="p-4 space-y-3">
                                                    <div className="space-y-1">
                                                        <p className="text-[10px] font-bold text-gray-500 uppercase">Nominee Name</p>
                                                        <Input
                                                            value={nominee.name}
                                                            onChange={(e) => upsertNominee({ ...nominee, name: e.target.value })}
                                                            className="bg-gray-900 border-gray-800 h-8 text-sm"
                                                        />
                                                    </div>
                                                    <div className="flex justify-between gap-4">
                                                        <div className="flex-1 space-y-1">
                                                            <p className="text-[10px] font-bold text-gray-500 uppercase">Relation</p>
                                                            <Input
                                                                value={nominee.relation}
                                                                onChange={(e) => upsertNominee({ ...nominee, relation: e.target.value })}
                                                                className="bg-gray-900 border-gray-800 h-8 text-sm"
                                                            />
                                                        </div>
                                                        <div className="w-24 space-y-1">
                                                            <p className="text-[10px] font-bold text-gray-500 uppercase">Share %</p>
                                                            <Input
                                                                type="number"
                                                                value={nominee.allocation}
                                                                onChange={(e) => upsertNominee({ ...nominee, allocation: parseFloat(e.target.value) || 0 })}
                                                                className="bg-gray-900 border-gray-800 h-8 text-sm"
                                                            />
                                                        </div>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-10 border-2 border-dashed border-gray-800 rounded-xl">
                                        <p className="text-gray-500 text-sm">No nominees added yet</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    )}
                </div>

                {/* Watchlist Section - Only for Investors */}
                {userRole === "INVESTOR" && (
                    <div className="space-y-6">
                        <Card className="glass-card bg-gray-900/40 border-gray-800 h-fit">
                            <CardHeader className="pb-3 border-b border-gray-800 flex flex-row items-center justify-between">
                                <div>
                                    <CardTitle className="text-lg flex items-center gap-2">
                                        <Star className="h-5 w-5 text-amber-400 fill-amber-400" />
                                        Live Watchlist
                                    </CardTitle>
                                </div>
                                <div className="h-8 w-8 flex items-center justify-center rounded-full bg-amber-400/10 text-amber-400">
                                    <span className="text-xs font-black">{watchlist.length}</span>
                                </div>
                            </CardHeader>
                            <CardContent className="p-0">
                                <div className="divide-y divide-gray-800/50">
                                    {Object.values(marketData).filter(s => watchlist.includes(s.symbol)).map((stock) => (
                                        <WatchlistItem key={stock.symbol} stock={stock} onRemove={() => toggleWatchlist(stock.symbol)} />
                                    ))}
                                    {watchlist.length === 0 && (
                                        <div className="p-8 text-center text-gray-500">
                                            <Star className="h-8 w-8 mx-auto mb-2 opacity-10" />
                                            <p className="text-sm">Your watchlist is empty</p>
                                            <p className="text-[10px]">Add stocks from Explore to track them here</p>
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="bg-violet-600/5 border-violet-500/10">
                            <CardContent className="p-6 space-y-4">
                                <div className="h-10 w-10 rounded-xl bg-violet-600/20 text-violet-400 flex items-center justify-center">
                                    <Bell className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="text-md font-bold text-white">Price Alerts</h3>
                                    <p className="text-xs text-gray-400">Get notified when stocks hit your target price</p>
                                </div>
                                <Button className="w-full bg-violet-600 hover:bg-violet-700 font-bold">Configure Alerts</Button>
                            </CardContent>
                        </Card>
                    </div>
                )}
            </div>

            {/* Password Modal Mock */}
            {showPasswordModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
                    <Card className="w-full max-w-md bg-gray-950 border-gray-800 relative">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="absolute top-2 right-2 text-gray-500 hover:text-white"
                            onClick={() => setShowPasswordModal(false)}
                        >
                            <X className="h-4 w-4" />
                        </Button>
                        <CardHeader>
                            <CardTitle>Change Password</CardTitle>
                            <CardDescription>Update your secure access credentials</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-xs text-gray-500 uppercase font-bold">Current Password</label>
                                <Input type="password" placeholder="••••••••" className="bg-gray-900 border-gray-800" />
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs text-gray-500 uppercase font-bold">New Password</label>
                                <Input type="password" placeholder="••••••••" className="bg-gray-900 border-gray-800" />
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs text-gray-500 uppercase font-bold">Confirm Password</label>
                                <Input type="password" placeholder="••••••••" className="bg-gray-900 border-gray-800" />
                            </div>
                            <Button className="w-full bg-violet-600 hover:bg-violet-700 mt-4" onClick={() => setShowPasswordModal(false)}>
                                Update Password
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            )}
        </div>
    );
}

function WatchlistItem({ stock, onRemove }: { stock: StockData, onRemove: () => void }) {
    const isPositive = stock.changePercent >= 0;

    return (
        <div className="flex items-center justify-between px-4 py-4 hover:bg-white/[0.02] transition-colors group">
            <div className="flex gap-3 items-center">
                <div className={`h-8 w-8 rounded-lg flex items-center justify-center font-bold text-xs ${isPositive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                    {stock.symbol[0]}
                </div>
                <div>
                    <p className="font-bold text-sm text-white">{stock.symbol}</p>
                    <p className="text-[10px] text-gray-500">{stock.name}</p>
                </div>
            </div>
            <div className="flex items-center gap-4">
                <div className="text-right">
                    <p className="text-sm font-bold text-white">₹{stock.price.toLocaleString('en-IN')}</p>
                    <div className={`flex items-center justify-end gap-1 text-[10px] font-bold ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {isPositive ? <ArrowUpRight className="h-2 w-2" /> : <ArrowDownLeft className="h-2 w-2" />}
                        {Math.abs(stock.changePercent).toFixed(2)}%
                    </div>
                </div>
                <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-gray-600 hover:text-rose-500 hover:bg-rose-500/10 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={onRemove}
                >
                    <Trash2 className="h-4 w-4" />
                </Button>
            </div>
        </div>
    );
}
