"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  rpc,
  Contract,
  TransactionBuilder,
  nativeToScVal,
  scValToNative,
  BASE_FEE,
  Transaction,
} from "@stellar/stellar-sdk";
import { RPC_URL, NETWORK_PASSPHRASE, CONTRACT_ADDRESS, POLL_INTERVAL } from "@/lib/constants";
import { useWalletStore } from "@/store/wallet";

// Campaign type matching the Rust contract
export interface CampaignParsed {
  id: number;
  creator: string;
  title: string;
  description: string;
  goal: string;
  deadline: number;
  claimed: boolean;
  total_pledged: string;
  expired: boolean;
  goalMet: boolean;
}

function parseCampaign(id: number, raw: any): CampaignParsed {
  const deadline = Number(raw.deadline ?? 0);
  const now = Math.floor(Date.now() / 1000);
  const goal = BigInt(raw.goal ?? 0);
  const total = BigInt(raw.total_pledged ?? 0);
  return {
    id,
    creator: raw.creator ?? "",
    title: raw.title ?? "",
    description: raw.description ?? "",
    goal: goal.toString(),
    deadline,
    claimed: raw.claimed ?? false,
    total_pledged: total.toString(),
    expired: now > deadline,
    goalMet: total >= goal,
  };
}

function getServer(): rpc.Server {
  return new rpc.Server(RPC_URL);
}

// Build and send a Soroban contract read call
async function readContract(method: string, args: any[]) {
  const server = getServer();
  const contract = new Contract(CONTRACT_ADDRESS);

  // Build a minimal transaction to simulate the contract call
  const op = contract.call(method, ...args);
  const source = await server.getAccount(
    "GBZC6Y2Y7Q3Z2O3Q3Z2O3Q3Z2O3Q3Z2O3Q3Z2O3Q3Z2O3Q3Z2O3Q3Z2O3"
  );

  const tx = new TransactionBuilder(source, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(op)
    .setTimeout(30)
    .build();

  const sim = await server.simulateTransaction(tx);

  if ("error" in sim && sim.error) {
    throw new Error(`Contract read failed: ${sim.error}`);
  }

  if (!("result" in sim) || !sim.result) {
    throw new Error("Contract read failed: no result in simulation response");
  }

  return scValToNative(sim.result.retval);
}

// Build, sign, and send a Soroban state-changing call
async function sendContract(
  method: string,
  args: any[],
  address: string
): Promise<string> {
  const { StellarWalletsKit } = await import("@creit.tech/stellar-wallets-kit/sdk");

  const server = getServer();
  const contract = new Contract(CONTRACT_ADDRESS);
  const account = await server.getAccount(address);

  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(30)
    .build();

  // Simulate first to get footprint/soroban data
  const sim = await server.simulateTransaction(tx);

  if ("error" in sim && sim.error) {
    throw new Error(`Simulation failed: ${sim.error}`);
  }

  // Assemble the transaction with required resources (soroban footpoints, etc.)
  const preparedTx = rpc.assembleTransaction(tx, sim).build();

  // Sign with StellarWalletsKit
  const { signedTxXdr } = await StellarWalletsKit.signTransaction(
    preparedTx.toXDR(),
    { networkPassphrase: NETWORK_PASSPHRASE, address }
  );

  // Parse and submit
  const signedTx = new Transaction(signedTxXdr, NETWORK_PASSPHRASE);
  const sendResult = await server.sendTransaction(signedTx);

  if (sendResult.status === "ERROR") {
    throw new Error(
      `Send failed: ${sendResult.errorResult?.toString() || "Unknown error"}`
    );
  }

  if (sendResult.status === "PENDING") {
    const hash = sendResult.hash;
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 1000));
      const getResult = await server.getTransaction(hash);
      if (getResult.status === "SUCCESS") return hash;
      if (getResult.status === "FAILED")
        throw new Error("Transaction failed");
    }
    throw new Error("Transaction timed out");
  }

  return sendResult.hash;
}

// ====== React Query Hooks ======

export function useTotalCampaigns() {
  return useQuery({
    queryKey: ["crowdfund", "totalCampaigns"],
    queryFn: async () => {
      if (!CONTRACT_ADDRESS) return 0n;
      const result = await readContract("total_campaigns", []);
      return BigInt(result ?? 0);
    },
    enabled: !!CONTRACT_ADDRESS,
    refetchInterval: POLL_INTERVAL,
  });
}

export function useCampaign(id: number | null) {
  return useQuery({
    queryKey: ["crowdfund", "campaign", id],
    queryFn: async () => {
      if (!CONTRACT_ADDRESS || id === null)
        throw new Error("No campaign ID");
      const raw = await readContract("get_campaign", [
        nativeToScVal(id, { type: "u64" }),
      ]);
      return parseCampaign(id, raw);
    },
    enabled: !!CONTRACT_ADDRESS && id !== null,
    refetchInterval: POLL_INTERVAL,
  });
}

export function useCampaigns(ids: number[]) {
  return useQuery({
    queryKey: ["crowdfund", "campaigns", ids],
    queryFn: async () => {
      if (!CONTRACT_ADDRESS) return [];
      const results = await Promise.allSettled(
        ids.map((id) =>
          readContract("get_campaign", [
            nativeToScVal(id, { type: "u64" }),
          ]).then((raw) => parseCampaign(id, raw))
        )
      );
      return results
        .filter((r) => r.status === "fulfilled")
        .map(
          (r) => (r as PromiseFulfilledResult<CampaignParsed>).value
        );
    },
    enabled: !!CONTRACT_ADDRESS && ids.length > 0,
    refetchInterval: POLL_INTERVAL,
  });
}

export function usePledge(
  campaignId: number | null,
  backer: string | null
) {
  return useQuery({
    queryKey: ["crowdfund", "pledge", campaignId, backer],
    queryFn: async () => {
      if (!CONTRACT_ADDRESS || campaignId === null || !backer)
        return 0n;
      const result = await readContract("get_pledge", [
        nativeToScVal(campaignId, { type: "u64" }),
        nativeToScVal(backer, { type: "address" }),
      ]);
      return BigInt(result ?? 0);
    },
    enabled:
      !!CONTRACT_ADDRESS && campaignId !== null && !!backer,
    refetchInterval: POLL_INTERVAL,
  });
}

// ====== Mutation Hooks ======

export function useCreateCampaign() {
  const queryClient = useQueryClient();
  const addTransaction = useWalletStore((s) => s.addTransaction);
  const addActivity = useWalletStore((s) => s.addActivity);

  return useMutation({
    mutationFn: async ({
      creator,
      title,
      description,
      goal,
      deadline,
    }: {
      creator: string;
      title: string;
      description: string;
      goal: bigint;
      deadline: number;
    }) => {
      const hash = await sendContract(
        "create",
        [
          nativeToScVal(creator, { type: "address" }),
          nativeToScVal(title, { type: "string" }),
          nativeToScVal(description, { type: "string" }),
          nativeToScVal(goal, { type: "i128" }),
          nativeToScVal(deadline, { type: "u64" }),
        ],
        creator
      );
      return { hash, title };
    },
    onSuccess: ({ hash, title }) => {
      addTransaction({
        hash,
        method: "create",
        status: "success",
        timestamp: Date.now(),
      });
      addActivity({
        id: hash,
        type: "create",
        title: "Campaign Created",
        description: `Created campaign "${title}"`,
        timestamp: Date.now(),
        txHash: hash,
      });
      queryClient.invalidateQueries({ queryKey: ["crowdfund"] });
    },
    onError: (err: Error, _variables) => {
      addTransaction({
        hash: `err-${Date.now()}`,
        method: "create",
        status: "error",
        timestamp: Date.now(),
        error: err.message,
      });
    },
  });
}

export function usePledgeCampaign() {
  const queryClient = useQueryClient();
  const addTransaction = useWalletStore((s) => s.addTransaction);
  const addActivity = useWalletStore((s) => s.addActivity);

  return useMutation({
    mutationFn: async ({
      backer,
      campaign_id,
      amount,
    }: {
      backer: string;
      campaign_id: number;
      amount: bigint;
    }) => {
      const hash = await sendContract(
        "pledge",
        [
          nativeToScVal(backer, { type: "address" }),
          nativeToScVal(campaign_id, { type: "u64" }),
          nativeToScVal(amount, { type: "i128" }),
        ],
        backer
      );
      return { hash, campaign_id, amount: amount.toString() };
    },
    onSuccess: ({ hash, campaign_id, amount }) => {
      addTransaction({
        hash,
        method: "pledge",
        status: "success",
        timestamp: Date.now(),
      });
      addActivity({
        id: hash,
        type: "pledge",
        title: "Pledge Made",
        description: `Pledged ${amount} tokens to campaign #${campaign_id}`,
        timestamp: Date.now(),
        txHash: hash,
      });
      queryClient.invalidateQueries({ queryKey: ["crowdfund"] });
    },
    onError: (err: Error) => {
      addTransaction({
        hash: `err-${Date.now()}`,
        method: "pledge",
        status: "error",
        timestamp: Date.now(),
        error: err.message,
      });
    },
  });
}

export function useClaimCampaign() {
  const queryClient = useQueryClient();
  const addTransaction = useWalletStore((s) => s.addTransaction);
  const addActivity = useWalletStore((s) => s.addActivity);

  return useMutation({
    mutationFn: async ({
      caller,
      campaign_id,
    }: {
      caller: string;
      campaign_id: number;
    }) => {
      const hash = await sendContract(
        "claim",
        [nativeToScVal(campaign_id, { type: "u64" })],
        caller
      );
      return { hash, campaign_id };
    },
    onSuccess: ({ hash, campaign_id }) => {
      addTransaction({
        hash,
        method: "claim",
        status: "success",
        timestamp: Date.now(),
      });
      addActivity({
        id: hash,
        type: "claim",
        title: "Campaign Claimed",
        description: `Campaign #${campaign_id} was claimed`,
        timestamp: Date.now(),
        txHash: hash,
      });
      queryClient.invalidateQueries({ queryKey: ["crowdfund"] });
    },
    onError: (err: Error) => {
      addTransaction({
        hash: `err-${Date.now()}`,
        method: "claim",
        status: "error",
        timestamp: Date.now(),
        error: err.message,
      });
    },
  });
}

export function useRefundCampaign() {
  const queryClient = useQueryClient();
  const addTransaction = useWalletStore((s) => s.addTransaction);
  const addActivity = useWalletStore((s) => s.addActivity);

  return useMutation({
    mutationFn: async ({
      backer,
      campaign_id,
    }: {
      backer: string;
      campaign_id: number;
    }) => {
      const hash = await sendContract(
        "refund",
        [
          nativeToScVal(backer, { type: "address" }),
          nativeToScVal(campaign_id, { type: "u64" }),
        ],
        backer
      );
      return { hash, campaign_id };
    },
    onSuccess: ({ hash, campaign_id }) => {
      addTransaction({
        hash,
        method: "refund",
        status: "success",
        timestamp: Date.now(),
      });
      addActivity({
        id: hash,
        type: "refund",
        title: "Refund Received",
        description: `Refund for campaign #${campaign_id}`,
        timestamp: Date.now(),
        txHash: hash,
      });
      queryClient.invalidateQueries({ queryKey: ["crowdfund"] });
    },
    onError: (err: Error) => {
      addTransaction({
        hash: `err-${Date.now()}`,
        method: "refund",
        status: "error",
        timestamp: Date.now(),
        error: err.message,
      });
    },
  });
}
