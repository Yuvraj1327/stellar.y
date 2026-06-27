"use client";

import { useState } from "react";
import { useWalletStore } from "@/store/wallet";
import { useCreateCampaign } from "@/hooks/use-contract";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, AlertCircle } from "lucide-react";

export function CampaignCreate() {
  const { address, isConnected } = useWalletStore();
  const createCampaign = useCreateCampaign();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [goal, setGoal] = useState("");
  const [deadlineDays, setDeadlineDays] = useState("7");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) return setError("Title is required");
    if (!description.trim()) return setError("Description is required");
    if (!goal || BigInt(goal) <= 0n) return setError("Goal must be a positive integer");
    if (!deadlineDays || parseInt(deadlineDays) <= 0) return setError("Deadline must be in the future");

    const now = Math.floor(Date.now() / 1000);
    const deadline = now + parseInt(deadlineDays) * 86400;

    try {
      await createCampaign.mutateAsync({
        creator: address!,
        title: title.trim(),
        description: description.trim(),
        goal: BigInt(goal),
        deadline,
      });
      // Reset form on success
      setTitle("");
      setDescription("");
      setGoal("");
      setDeadlineDays("7");
    } catch (err: any) {
      setError(err.message || "Failed to create campaign");
    }
  };

  if (!isConnected) return null;

  return (
    <Card className="mb-8">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Plus className="h-5 w-5 text-blue-500" />
          <CardTitle className="text-lg">Create Campaign</CardTitle>
        </div>
        <CardDescription>
          Start a new crowdfunding campaign
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Title</label>
            <Input
              placeholder="Save the Forest"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <Textarea
              placeholder="Help us plant 1000 trees..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                Goal <Badge variant="outline" className="text-[10px] ml-1">tokens</Badge>
              </label>
              <Input
                type="number"
                min="1"
                placeholder="1000"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Duration <Badge variant="outline" className="text-[10px] ml-1">days</Badge>
              </label>
              <Input
                type="number"
                min="1"
                placeholder="7"
                value={deadlineDays}
                onChange={(e) => setDeadlineDays(e.target.value)}
                required
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-sm text-red-500 bg-red-50 dark:bg-red-900/20 p-3 rounded-md">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              {error}
            </div>
          )}

          <Button
            type="submit"
            disabled={createCampaign.isPending}
            className="w-full"
          >
            {createCampaign.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating...
              </>
            ) : (
              "Create Campaign"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
