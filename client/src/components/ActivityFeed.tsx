"use client";

import { useWalletStore, type Activity } from "@/store/wallet";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ExternalLink, Activity as ActivityIcon, PlusCircle, HandCoins, Trophy, Undo2 } from "lucide-react";
import { getTxExplorerUrl } from "@/lib/utils";

const typeIcons = {
  create: PlusCircle,
  pledge: HandCoins,
  claim: Trophy,
  refund: Undo2,
  wallet: ActivityIcon,
};

const typeColors = {
  create: "text-blue-500 bg-blue-50 dark:bg-blue-900/20",
  pledge: "text-amber-500 bg-amber-50 dark:bg-amber-900/20",
  claim: "text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20",
  refund: "text-red-500 bg-red-50 dark:bg-red-900/20",
  wallet: "text-zinc-500 bg-zinc-50 dark:bg-zinc-900/20",
};

function ActivityRow({ activity }: { activity: Activity }) {
  const { networkPassphrase } = useWalletStore();
  const Icon = typeIcons[activity.type];

  return (
    <div className="flex gap-3 py-3 border-b border-zinc-100 dark:border-zinc-800 last:border-0">
      <div
        className={`h-8 w-8 rounded-full flex items-center justify-center flex-shrink-0 ${typeColors[activity.type]}`}
      >
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{activity.title}</p>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
          {activity.description}
        </p>
        <p className="text-[10px] text-zinc-400 mt-0.5">
          {new Date(activity.timestamp).toLocaleString()}
        </p>
      </div>
      {activity.txHash && (
        <a
          href={getTxExplorerUrl(activity.txHash, networkPassphrase)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-shrink-0"
        >
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <ExternalLink className="h-3.5 w-3.5" />
          </Button>
        </a>
      )}
    </div>
  );
}

export function ActivityFeed() {
  const { activities } = useWalletStore();

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <ActivityIcon className="h-5 w-5 text-zinc-500" />
          <CardTitle className="text-lg">Activity Feed</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <p className="text-sm text-zinc-400 text-center py-6">
            No activity yet. Interact with campaigns to see your activity here.
          </p>
        ) : (
          <div className="divide-y">
            {activities.map((activity) => (
              <ActivityRow key={activity.id} activity={activity} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
