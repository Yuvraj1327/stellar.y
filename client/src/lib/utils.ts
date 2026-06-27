import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function shortenAddress(address: string, chars = 6): string {
  if (address.length <= chars * 2 + 3) return address;
  return `${address.slice(0, chars)}...${address.slice(-chars)}`;
}

export function formatBalance(balance: string | number, decimals = 7): string {
  const num = typeof balance === "string" ? parseFloat(balance) : balance;
  if (num === 0) return "0";
  if (num < 0.00001) return "< 0.00001";
  return num.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: decimals,
  });
}

export function formatTimestamp(ts: number): string {
  return new Date(ts * 1000).toLocaleString();
}

export function getExplorerUrl(networkPassphrase: string): string {
  return networkPassphrase.includes("Test")
    ? "https://stellar.expert/explorer/testnet"
    : "https://stellar.expert/explorer/public";
}

export function getTxExplorerUrl(txHash: string, networkPassphrase: string): string {
  const base = getExplorerUrl(networkPassphrase);
  return `${base}/tx/${txHash}`;
}

export function getAccountExplorerUrl(address: string, networkPassphrase: string): string {
  const base = getExplorerUrl(networkPassphrase);
  return `${base}/account/${address}`;
}
