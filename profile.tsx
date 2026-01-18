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
    Eye,
    EyeOff,
    Bell,
    Star,
    Settings,
    TrendingUp,
    ArrowUpRight,
    ArrowDownLeft,
    X
} from "lucide-react";
import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTradeStore, Nominee } from "@/store/trade-store";
import { toast } from "sonner";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";

export default function ProfilePage() {
    const { data: session, update: updateSession } = useSession();
    const { profile, updateProfile, nominees, upsertNominee, removeNominee, watchlist, toggleWatchlist, marketData } = useTradeStore();

    const [isEditing, setIsEditing] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [formData, setFormData] = useState({ ...profile });
    const [showPasswordModal, setShowPasswordModal] = useState(false);

    // Fetch persistent profile data on mount
    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await fetch("/api/user/profile");
                if (res.ok) {
                    const data = await res.json();
                    const mergedData = {
                        ...profile,
                        name: data.name || profile.name,
                        email: data.email || profile.email,
                        mobile: data.mobile || profile.mobile,
                        dob: data.dob || profile.dob,
                    };
                    setFormData(mergedData);
                    updateProfile(mergedData);

                    // Sync nominees from DB to store
                    if (data.nominees && Array.isArray(data.nominees)) {
                        // Clear and re-add to sync strictly with DB
                        // Or just upsert each. For now, let's assume store should match DB.
                        data.nominees.forEach((n: Nominee) => upsertNominee(n));
                    }
                }
            } catch (error) {
                console.error("Failed to fetch profile:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchProfile();
    }, []);

    const handleProfileSave = async () => {
        try {
            setIsLoading(true);
            const res = await fetch("/api/user/profile", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: formData.name,
                    mobile: formData.mobile,
                    dob: formData.dob,
                    nominees: nominees, // Include nominees for sync
                }),
            });

            if (!res.ok) throw new Error("Failed to save profile");

            const updatedData = await res.json();

            // Sync with local state
            updateProfile(formData);

            // Update NextAuth session to reflect name change globally
            await updateSession({ name: updatedData.name });

            setIsEditing(false);
            toast.success("Profile & Nominees saved to database!");
        } catch (error) {
            toast.error("Failed to save changes. Please try again.");
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleAddNominee = () => {
        if (nominees.length >= 3) {
            toast.error("Maximum 3 nominees allowed");
            return;
        }
        const newNominee: Nominee = {
            id: Math.random().toString(36).substr(2, 9),
            name: "New Nominee",
            relation: "Spouse",
            dob: "1995-01-01",
            allocation: 0
        };
        upsertNominee(newNominee);
    };

    return (
        <div className="container mx-auto px-4 py-8 space-y-8 pb-20">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                        <User className="h-8 w-8 text-violet-500" />
                        Investor Profile
                    </h1>
                    <p className="text-gray-400">Manage your account settings, nominees, and preferences</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" className="border-gray-800 bg-gray-950/50 hover:bg-gray-900">
                        <Settings className="mr-2 h-4 w-4" />
                        Account Settings
                    </Button>
                    <Button variant="outline" className="border-gray-800 bg-gray-950/50 hover:bg-gray-900">
                        <Shield className="mr-2 h-4 w-4" />
                        Security
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-8">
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
                                className={isEditing ? "bg-violet-600 hover:bg-violet-700" : "border-gray-800"}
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
                                    disabled={!isEditing}
                                    className="bg-gray-950 border-gray-800 disabled:opacity-70"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-gray-500 uppercase flex items-center gap-2">
                                    <Phone className="h-3 w-3" /> Mobile Number
                                </label>
                                <Input
                                    value={formData.mobile}
                                    onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                                    disabled={!isEditing}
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
                            <div className="md:col-span-2 pt-4">
                                <Button variant="ghost" className="text-violet-400 hover:text-violet-300 p-0 text-sm h-auto" onClick={() => setShowPasswordModal(true)}>
                                    Change Login Password
                                </Button>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Nominees section */}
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
                                {nominees.length > 0 && (
                                    <Button
                                        variant={isEditing ? "default" : "outline"}
                                        size="sm"
                                        className={isEditing ? "bg-violet-600" : "border-gray-800"}
                                        onClick={() => isEditing ? handleProfileSave() : setIsEditing(true)}
                                    >
                                        {isEditing ? "Save Nominees" : "Edit Nominees"}
                                    </Button>
                                )}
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
                                                        disabled={!isEditing}
                                                        onChange={(e) => {
                                                            const newNominees = [...nominees];
                                                            newNominees[idx].name = e.target.value;
                                                            // updateProfile({ nominees: newNominees } as any); 
                                                            // Since store doesn't support complex nested updates easily via updateProfile
                                                            // I'll use upsertNominee for direct sync
                                                            upsertNominee({ ...nominee, name: e.target.value });
                                                        }}
                                                        className="bg-gray-900 border-gray-800 h-8 text-sm disabled:border-transparent disabled:bg-transparent disabled:px-0"
                                                    />
                                                </div>
                                                <div className="flex justify-between gap-4">
                                                    <div className="flex-1 space-y-1">
                                                        <p className="text-[10px] font-bold text-gray-500 uppercase">Relation</p>
                                                        <Input
                                                            value={nominee.relation}
                                                            disabled={!isEditing}
                                                            onChange={(e) => upsertNominee({ ...nominee, relation: e.target.value })}
                                                            className="bg-gray-900 border-gray-800 h-8 text-sm disabled:border-transparent disabled:bg-transparent disabled:px-0"
                                                        />
                                                    </div>
                                                    <div className="w-24 space-y-1">
                                                        <p className="text-[10px] font-bold text-gray-500 uppercase">Share %</p>
                                                        <Input
                                                            type="number"
                                                            value={nominee.allocation}
                                                            disabled={!isEditing}
                                                            onChange={(e) => upsertNominee({ ...nominee, allocation: parseFloat(e.target.value) || 0 })}
                                                            className="bg-gray-900 border-gray-800 h-8 text-sm disabled:border-transparent disabled:bg-transparent disabled:px-0"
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
                </div>

                {/* Watchlist Section */}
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

function WatchlistItem({ stock, onRemove }: { stock: any, onRemove: () => void }) {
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
