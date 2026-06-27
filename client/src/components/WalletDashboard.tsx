"use client";

import { useWalletStore } from "@/store/wallet";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, Copy, Check } from "lucide-react";
import { shortenAddress, getAccountExplorerUrl } from "@/lib/utils";
import { useState } from "react";

export function WalletDashboard() {
  const { address, networkPassphrase, isConnected } = useWalletStore();
  const [copied, setCopied] = useState(false);

  if (!isConnected || !address) return null;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const explorerUrl = getAccountExplorerUrl(address, networkPassphrase);
  const networkLabel = networkPassphrase.includes("Test") ? "Testnet" : "Mainnet";

  return (
    <Card className="mb-8">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center justify-between">
          <span>Wallet</span>
          <Badge variant="info" className="text-xs">
            {networkLabel}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="h-8 w-8 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-bold text-blue-600 dark:text-blue-300">
                {address.slice(0, 2)}
              </span>
            </div>
            <div className="min-w-0">
              <p className="font-mono text-sm font-medium truncate">
                {address}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Network: {networkPassphrase}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleCopy}>
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {copied ? "Copied" : "Copy"}
              </span>
            </Button>
            <a
              href={explorerUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button variant="outline" size="sm">
                <ExternalLink className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Explorer</span>
              </Button>
            </a>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
