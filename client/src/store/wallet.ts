import { create } from "zustand";

export interface TransactionRecord {
  hash: string;
  method: string;
  status: "pending" | "success" | "error";
  timestamp: number;
  error?: string;
}

export interface Activity {
  id: string;
  type: "create" | "pledge" | "claim" | "refund" | "wallet";
  title: string;
  description: string;
  timestamp: number;
  txHash?: string;
}

interface WalletState {
  address: string | null;
  networkPassphrase: string;
  isConnected: boolean;
  isKitReady: boolean;
  balances: Record<string, string>;
  transactions: TransactionRecord[];
  activities: Activity[];

  connect: () => Promise<string | null>;
  disconnect: () => Promise<void>;
  setKitReady: () => void;
  setAddress: (address: string) => void;
  setNetworkPassphrase: (passphrase: string) => void;
  onWalletChange: (event: { address?: string; networkPassphrase: string; network?: string }) => void;
  addTransaction: (tx: TransactionRecord) => void;
  updateTransaction: (hash: string, updates: Partial<TransactionRecord>) => void;
  addActivity: (activity: Activity) => void;
  setBalances: (balances: Record<string, string>) => void;
}

export const useWalletStore = create<WalletState>((set, get) => ({
  address: null,
  networkPassphrase: "Test SDF Network ; September 2015",
  isConnected: false,
  isKitReady: false,
  balances: {},
  transactions: [],
  activities: [],

  connect: async () => {
    try {
      const { StellarWalletsKit } = await import("@creit.tech/stellar-wallets-kit/sdk");
      const result = await StellarWalletsKit.authModal();
      if (result?.address) {
        set({ address: result.address, isConnected: true });
        return result.address;
      }
      return null;
    } catch (err) {
      console.error("Wallet connect failed:", err);
      return null;
    }
  },

  disconnect: async () => {
    try {
      const { StellarWalletsKit } = await import("@creit.tech/stellar-wallets-kit/sdk");
      await StellarWalletsKit.disconnect();
    } catch (err) {
      console.error("Wallet disconnect failed:", err);
    }
    set({ address: null, isConnected: false, balances: {} });
  },

  setKitReady: () => set({ isKitReady: true }),

  setAddress: (address) => set({ address, isConnected: !!address }),

  setNetworkPassphrase: (networkPassphrase) => set({ networkPassphrase }),

  onWalletChange: (event) => {
    const { address, networkPassphrase } = event;
    set({
      address: address ?? null,
      networkPassphrase: networkPassphrase || get().networkPassphrase,
      isConnected: !!address,
    });
  },

  addTransaction: (tx) =>
    set((state) => ({
      transactions: [tx, ...state.transactions].slice(0, 50),
    })),

  updateTransaction: (hash, updates) =>
    set((state) => ({
      transactions: state.transactions.map((tx) =>
        tx.hash === hash ? { ...tx, ...updates } : tx,
      ),
    })),

  addActivity: (activity) =>
    set((state) => ({
      activities: [activity, ...state.activities].slice(0, 100),
    })),

  setBalances: (balances) => set({ balances }),
}));
