"use client";

import { Navbar } from "@/components/Navbar";
import { WalletDashboard } from "@/components/WalletDashboard";
import { CampaignCreate } from "@/components/CampaignCreate";
import { CampaignList } from "@/components/CampaignList";
import { ActivityFeed } from "@/components/ActivityFeed";
import { TransactionHistory } from "@/components/TransactionHistory";
import { useWalletStore } from "@/store/wallet";
import { Separator } from "@/components/ui/separator";

export default function Home() {
  const { isConnected } = useWalletStore();

  return (
    <div className="flex flex-col min-h-screen bg-zinc-50 dark:bg-black">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Wallet Dashboard */}
        <WalletDashboard />

        {/* Create Campaign (only when connected) */}
        {isConnected && <CampaignCreate />}

        {/* Campaigns */}
        <section className="mb-8">
          <h2 className="text-2xl font-bold mb-6">Campaigns</h2>
          <CampaignList />
        </section>

        {/* Side-by-side: Activity + History */}
        {isConnected && (
          <>
            <Separator className="my-8" />
            <div className="grid gap-8 md:grid-cols-2">
              <ActivityFeed />
              <TransactionHistory />
            </div>
          </>
        )}
      </main>

      <footer className="border-t border-zinc-200 dark:border-zinc-800 py-6 text-center text-sm text-zinc-400">
        <p>Crowdfund Soroban &mdash; Built on Stellar</p>
      </footer>
    </div>
  );
}
