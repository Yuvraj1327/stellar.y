"use client";

import { useTotalCampaigns, useCampaigns } from "@/hooks/use-contract";
import { CampaignCard } from "@/components/CampaignCard";
import { CONTRACT_ADDRESS } from "@/lib/constants";
import { Loader2, AlertCircle, PackageOpen } from "lucide-react";

export function CampaignList() {
  const { data: totalCampaigns, isLoading: countLoading, isError: countError } = useTotalCampaigns();
  const totalCount = Number(totalCampaigns ?? 0);

  // Build array of campaign IDs (1-based indexing from the contract)
  const campaignIds = Array.from({ length: totalCount }, (_, i) => i + 1);
  const { data: campaigns, isLoading: campaignsLoading, isError: campaignsError } = useCampaigns(campaignIds);

  if (!CONTRACT_ADDRESS) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <PackageOpen className="h-12 w-12 text-zinc-300 dark:text-zinc-600 mb-4" />
        <h3 className="text-lg font-semibold text-zinc-500 dark:text-zinc-400">
          No Contract Deployed
        </h3>
        <p className="text-sm text-zinc-400 dark:text-zinc-500 mt-2 max-w-md">
          Deploy the Crowdfund contract and set <code className="text-xs bg-zinc-100 dark:bg-zinc-800 px-1 py-0.5 rounded">CONTRACT_ADDRESS</code> in constants.ts to start.
        </p>
      </div>
    );
  }

  if (countLoading || campaignsLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-400" />
      </div>
    );
  }

  if (countError || campaignsError) {
    return (
      <div className="flex items-center justify-center py-16 text-red-500">
        <AlertCircle className="h-5 w-5 mr-2" />
        <span>Failed to load campaigns. Check your contract address and network.</span>
      </div>
    );
  }

  if (!campaigns || campaigns.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <PackageOpen className="h-12 w-12 text-zinc-300 dark:text-zinc-600 mb-4" />
        <h3 className="text-lg font-semibold text-zinc-500 dark:text-zinc-400">
          No Campaigns Yet
        </h3>
        <p className="text-sm text-zinc-400 dark:text-zinc-500 mt-2">
          Be the first to create a crowdfunding campaign.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {campaigns.map((campaign) => (
        <CampaignCard key={campaign.id} campaign={campaign} />
      ))}
    </div>
  );
}
