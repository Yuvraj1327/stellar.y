"use client";

import { useState } from "react";
import type { CampaignParsed } from "@/hooks/use-contract";
import { usePledgeCampaign, useClaimCampaign, useRefundCampaign } from "@/hooks/use-contract";
import { useWalletStore } from "@/store/wallet";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Loader2, Clock, Target, Users, AlertCircle, CheckCircle, XCircle } from "lucide-react";
import { formatTimestamp, shortenAddress } from "@/lib/utils";

interface CampaignCardProps {
  campaign: CampaignParsed;
}

export function CampaignCard({ campaign }: CampaignCardProps) {
  const { address, isConnected } = useWalletStore();
  const pledgeMutation = usePledgeCampaign();
  const claimMutation = useClaimCampaign();
  const refundMutation = useRefundCampaign();

  const [pledgeAmount, setPledgeAmount] = useState("");
  const [error, setError] = useState<string | null>(null);

  const isCreator = address === campaign.creator;
  const hasPledged = false; // We'd need to check per-user pledges

  const goalNum = parseFloat(campaign.goal);
  const pledgedNum = parseFloat(campaign.total_pledged);
  const progressPercent = goalNum > 0 ? Math.min(100, (pledgedNum / goalNum) * 100) : 0;

  const handlePledge = async () => {
    setError(null);
    if (!address || !pledgeAmount || BigInt(pledgeAmount) <= 0n) {
      setError("Enter a valid pledge amount");
      return;
    }
    try {
      await pledgeMutation.mutateAsync({
        backer: address,
        campaign_id: campaign.id,
        amount: BigInt(pledgeAmount),
      });
      setPledgeAmount("");
    } catch (err: any) {
      setError(err.message || "Pledge failed");
    }
  };

  const handleClaim = async () => {
    setError(null);
    if (!address) return;
    try {
      await claimMutation.mutateAsync({
        caller: address,
        campaign_id: campaign.id,
      });
    } catch (err: any) {
      setError(err.message || "Claim failed");
    }
  };

  const handleRefund = async () => {
    setError(null);
    if (!address) return;
    try {
      await refundMutation.mutateAsync({
        backer: address,
        campaign_id: campaign.id,
      });
    } catch (err: any) {
      setError(err.message || "Refund failed");
    }
  };

  const canPledge = isConnected && !campaign.claimed && !campaign.expired;
  const canClaim = isConnected && isCreator && campaign.expired && campaign.goalMet && !campaign.claimed;
  const canRefund = isConnected && campaign.expired && !campaign.goalMet && !campaign.claimed;

  return (
    <Card className="overflow-hidden">
      {/* Progress bar */}
      <div className="h-2 bg-zinc-100 dark:bg-zinc-800">
        <div
          className={`h-full transition-all duration-500 ${
            campaign.goalMet ? "bg-emerald-500" : "bg-blue-500"
          }`}
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-semibold text-base truncate">{campaign.title}</h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              by {shortenAddress(campaign.creator)}
            </p>
          </div>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {campaign.claimed && (
              <Badge variant="success">
                <CheckCircle className="h-3 w-3 mr-1" />
                Claimed
              </Badge>
            )}
            {campaign.expired && !campaign.claimed && !campaign.goalMet && (
              <Badge variant="destructive">
                <XCircle className="h-3 w-3 mr-1" />
                Failed
              </Badge>
            )}
            {campaign.expired && campaign.goalMet && !campaign.claimed && (
              <Badge variant="warning">
                <Clock className="h-3 w-3 mr-1" />
                Ready
              </Badge>
            )}
            {!campaign.expired && !campaign.claimed && (
              <Badge variant="info">
                <Clock className="h-3 w-3 mr-1" />
                Active
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="pb-3 space-y-3">
        <p className="text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2">
          {campaign.description}
        </p>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
            <Target className="h-4 w-4" />
            <span>Goal: <strong className="text-zinc-900 dark:text-zinc-100">{campaign.goal}</strong></span>
          </div>
          <div className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
            <Users className="h-4 w-4" />
            <span>Raised: <strong className="text-zinc-900 dark:text-zinc-100">{campaign.total_pledged}</strong></span>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span>{campaign.claimed ? "Ended" : campaign.expired ? "Expired" : formatTimestamp(campaign.deadline)}</span>
          <span>{progressPercent.toFixed(0)}% of goal</span>
        </div>
      </CardContent>

      <CardFooter className="flex-col gap-3 pt-0">
        {error && (
          <div className="flex items-center gap-2 text-xs text-red-500 bg-red-50 dark:bg-red-900/20 p-2 rounded w-full">
            <AlertCircle className="h-3 w-3 flex-shrink-0" />
            {error}
          </div>
        )}

        {canPledge && (
          <div className="flex gap-2 w-full">
            <Input
              type="number"
              min="1"
              placeholder="Amount"
              value={pledgeAmount}
              onChange={(e) => setPledgeAmount(e.target.value)}
              className="flex-1"
            />
            <Button
              size="sm"
              onClick={handlePledge}
              disabled={pledgeMutation.isPending}
            >
              {pledgeMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                "Pledge"
              )}
            </Button>
          </div>
        )}

        {canClaim && (
          <Button
            size="sm"
            onClick={handleClaim}
            disabled={claimMutation.isPending}
            className="w-full"
            variant="default"
          >
            {claimMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              "Claim Funds"
            )}
          </Button>
        )}

        {canRefund && (
          <Button
            size="sm"
            onClick={handleRefund}
            disabled={refundMutation.isPending}
            className="w-full"
            variant="destructive"
          >
            {refundMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              "Get Refund"
            )}
          </Button>
        )}

        {!isConnected && (
          <p className="text-xs text-zinc-400 text-center w-full">
            Connect wallet to pledge
          </p>
        )}
      </CardFooter>
    </Card>
  );
}
