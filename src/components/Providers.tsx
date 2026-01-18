"use client";

import { SessionProvider } from "next-auth/react";
import { TRPCProvider } from "@/lib/trpc";
import { Toaster } from "sonner";

export function Providers({ children }: { children: React.ReactNode }) {
    return (
        <SessionProvider>
            <TRPCProvider>
                {children}
                <Toaster
                    theme="dark"
                    position="top-right"
                    toastOptions={{
                        style: {
                            background: "rgb(17 24 39)",
                            border: "1px solid rgb(31 41 55)",
                            color: "rgb(243 244 246)",
                        },
                    }}
                />
            </TRPCProvider>
        </SessionProvider>
    );
}
