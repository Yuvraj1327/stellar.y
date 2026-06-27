"use client";

import { type ReactNode } from "react";
import { QueryProvider } from "@/providers/query";
import { WalletProvider } from "@/providers/wallet";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <WalletProvider>{children}</WalletProvider>
    </QueryProvider>
  );
}
