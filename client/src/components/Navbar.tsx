"use client";

import { useWalletStore } from "@/store/wallet";
import { Button } from "@/components/ui/button";
import { shortenAddress } from "@/lib/utils";
import { useState } from "react";
import { Wallet, LogOut, Loader2 } from "lucide-react";

export function Navbar() {
  const { address, isConnected, isKitReady, connect, disconnect } = useWalletStore();
  const [connecting, setConnecting] = useState(false);

  const handleConnect = async () => {
    setConnecting(true);
    try {
      await connect();
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    await disconnect();
  };

  return (
    <nav className="sticky top-0 z-40 w-full border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold tracking-tight">
              Crowdfund
              <span className="text-blue-500 ml-1">Soroban</span>
            </h1>
          </div>

          <div className="flex items-center gap-4">
            {!isConnected ? (
              <Button
                onClick={handleConnect}
                disabled={connecting || !isKitReady}
                size="sm"
              >
                {connecting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Wallet className="h-4 w-4" />
                )}
                {connecting ? "Connecting..." : "Connect Wallet"}
              </Button>
            ) : (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-sm">
                  <div className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span className="font-mono text-xs">
                    {address ? shortenAddress(address) : ""}
                  </span>
                </div>
                <Button
                  onClick={handleDisconnect}
                  variant="ghost"
                  size="icon"
                  title="Disconnect"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
