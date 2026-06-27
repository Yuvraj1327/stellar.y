"use client";

import { useEffect, type ReactNode } from "react";
import { useWalletStore } from "@/store/wallet";
import { NETWORK_PASSPHRASE } from "@/lib/constants";

export function WalletProvider({ children }: { children: ReactNode }) {
  const { setKitReady, onWalletChange } = useWalletStore();

  useEffect(() => {
    async function initKit() {
      try {
        const { StellarWalletsKit } = await import("@creit.tech/stellar-wallets-kit/sdk");
        const { defaultModules } = await import("@creit.tech/stellar-wallets-kit/modules/utils");
        const { Networks } = await import("@creit.tech/stellar-wallets-kit/types");
        const { KitEventType } = await import("@creit.tech/stellar-wallets-kit/types");

        StellarWalletsKit.init({
          modules: defaultModules(),
          network: Networks.TESTNET,
        });

        // Listen for wallet state changes
        StellarWalletsKit.on(KitEventType.STATE_UPDATED, (event) => {
          onWalletChange({
            address: event.payload.address,
            networkPassphrase: event.payload.networkPassphrase,
          });
        });

        // Check if already connected
        try {
          const { address } = await StellarWalletsKit.getAddress();
          if (address) {
            useWalletStore.getState().setAddress(address);
          }
        } catch {
          // Not connected yet, that's fine
        }

        setKitReady();
      } catch (err) {
        console.error("Failed to initialize StellarWalletsKit:", err);
        // Still mark as ready so the UI can show connect button
        setKitReady();
      }
    }

    initKit();
  }, []);

  return <>{children}</>;
}
