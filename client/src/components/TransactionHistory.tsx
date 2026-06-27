"use client";

import { useWalletStore, type TransactionRecord } from "@/store/wallet";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, History } from "lucide-react";
import { getTxExplorerUrl, shortenAddress } from "@/lib/utils";

function TxRow({ tx }: { tx: TransactionRecord }) {
  const { networkPassphrase } = useWalletStore();
  const explorerUrl = getTxExplorerUrl(tx.hash, networkPassphrase);

  const statusBadge = {
    pending: <Badge variant="warning">Pending</Badge>,
    success: <Badge variant="success">Success</Badge>,
    error: <Badge variant="destructive">Error</Badge>,
  };

  return (
    <div className="flex items-center justify-between py-3 border-b border-zinc-100 dark:border-zinc-800 last:border-0">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium capitalize">{tx.method}</span>
          {statusBadge[tx.status]}
        </div>
        <p className="text-xs text-zinc-400 mt-0.5">
          {new Date(tx.timestamp).toLocaleString()}
        </p>
        {tx.error && (
          <p className="text-xs text-red-400 mt-0.5 truncate max-w-xs">
            {tx.error}
          </p>
        )}
      </div>
      <a
        href={explorerUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex-shrink-0 ml-2"
      >
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <ExternalLink className="h-3.5 w-3.5" />
        </Button>
      </a>
    </div>
  );
}

export function TransactionHistory() {
  const { transactions } = useWalletStore();

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-zinc-500" />
          <CardTitle className="text-lg">Transaction History</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        {transactions.length === 0 ? (
          <p className="text-sm text-zinc-400 text-center py-6">
            No transactions yet. Connect your wallet and interact with campaigns to see them here.
          </p>
        ) : (
          <div className="divide-y">
            {transactions.map((tx) => (
              <TxRow key={tx.hash} tx={tx} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
