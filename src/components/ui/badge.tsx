import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
    "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
    {
        variants: {
            variant: {
                default:
                    "border-transparent bg-violet-500/20 text-violet-400",
                secondary:
                    "border-transparent bg-gray-800 text-gray-300",
                destructive:
                    "border-transparent bg-red-500/20 text-red-400",
                outline: "border-gray-700 text-gray-300",
                success: "border-transparent bg-emerald-500/20 text-emerald-400",
                warning: "border-transparent bg-amber-500/20 text-amber-400",
                intraday: "border-blue-500/30 bg-blue-500/20 text-blue-400",
                swing: "border-purple-500/30 bg-purple-500/20 text-purple-400",
                positional: "border-green-500/30 bg-green-500/20 text-green-400",
                options: "border-orange-500/30 bg-orange-500/20 text-orange-400",
            },
        },
        defaultVariants: {
            variant: "default",
        },
    }
)

export interface BadgeProps
    extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> { }

function Badge({ className, variant, ...props }: BadgeProps) {
    return (
        <div className={cn(badgeVariants({ variant }), className)} {...props} />
    )
}

export { Badge, badgeVariants }
