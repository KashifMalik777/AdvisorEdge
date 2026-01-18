import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
    }).format(amount);
}

export function formatPercentage(value: number): string {
    return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

export function formatNumber(value: number): string {
    return new Intl.NumberFormat("en-IN").format(value);
}

export function getRiskLevel(risk: number): "Low" | "Medium" | "High" {
    if (risk < 0.3) return "Low";
    if (risk < 0.6) return "Medium";
    return "High";
}

export function getRiskColor(risk: number): string {
    if (risk < 0.3) return "text-green-500";
    if (risk < 0.6) return "text-yellow-500";
    return "text-red-500";
}

export function getTrustScoreColor(score: number): string {
    if (score >= 8) return "text-green-500";
    if (score >= 6) return "text-yellow-500";
    return "text-red-500";
}

export function getStyleBadgeColor(style: string): string {
    const colors: Record<string, string> = {
        INTRADAY: "bg-blue-500/20 text-blue-400 border-blue-500/30",
        SWING: "bg-purple-500/20 text-purple-400 border-purple-500/30",
        POSITIONAL: "bg-green-500/20 text-green-400 border-green-500/30",
        OPTIONS: "bg-orange-500/20 text-orange-400 border-orange-500/30",
    };
    return colors[style] || "bg-gray-500/20 text-gray-400 border-gray-500/30";
}

export function getStatusColor(status: string): string {
    const colors: Record<string, string> = {
        OPEN: "bg-blue-500/20 text-blue-400",
        HIT_TARGET: "bg-green-500/20 text-green-400",
        HIT_SL: "bg-red-500/20 text-red-400",
        EXPIRED: "bg-gray-500/20 text-gray-400",
    };
    return colors[status] || "bg-gray-500/20 text-gray-400";
}

export function timeAgo(date: Date): string {
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);

    const intervals = {
        year: 31536000,
        month: 2592000,
        week: 604800,
        day: 86400,
        hour: 3600,
        minute: 60,
        second: 1,
    };

    for (const [unit, secondsInUnit] of Object.entries(intervals)) {
        const interval = Math.floor(seconds / secondsInUnit);
        if (interval >= 1) {
            return `${interval} ${unit}${interval === 1 ? "" : "s"} ago`;
        }
    }
    return "just now";
}
