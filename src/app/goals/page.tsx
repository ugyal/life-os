"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { AppShell } from "@/components/layout/AppShell";
import {
  addDocument,
  subscribeToCollection,
  removeDocument,
  userDoc,
} from "@/lib/firestore";
import { updateDoc } from "firebase/firestore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Goal } from "@/lib/types";
import { toast } from "sonner";

const goalCategories = ["fitness", "business", "learning", "financial", "personal"] as const;
const categoryColors: Record<string, string> = {
  fitness: "bg-emerald-500",
  business: "bg-blue-500",
  learning: "bg-amber-500",
  financial: "bg-violet-500",
  personal: "bg-pink-500",
};

export default function GoalsPage() {
  const { user } = useAuth();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Goal["category"]>("personal");
  const [targetValue, setTargetValue] = useState(100);
  const [unit, setUnit] = useState("");
  const [targetDate, setTargetDate] = useState("");

  useEffect(() => {
    if (!user) return;
    const unsub = subscribeToCollection(
      user.uid,
      "goals",
      (docs) => setGoals(docs as Goal[])
    );
    return unsub;
  }, [user]);

  async function addGoal(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !title.trim()) return;
    try {
      await addDocument(user.uid, "goals", {
        title: title.trim(),
        category,
        targetValue,
        currentValue: 0,
        unit,
        targetDate: targetDate || null,
        isCompleted: false,
      });
      setTitle("");
      setTargetValue(100);
      setUnit("");
      setTargetDate("");
      setDialogOpen(false);
    } catch {
      toast.error("Failed to add goal");
    }
  }

  async function updateProgress(goalId: string, newValue: number) {
    if (!user) return;
    const goal = goals.find((g) => g.id === goalId);
    if (!goal) return;
    try {
      const ref = userDoc(user.uid, "goals", goalId);
      await updateDoc(ref, {
        currentValue: newValue,
        isCompleted: newValue >= goal.targetValue,
      });
    } catch {
      toast.error("Failed to update progress");
    }
  }

  async function deleteGoal(id: string) {
    if (!user) return;
    try {
      await removeDocument(user.uid, "goals", id);
    } catch {
      toast.error("Failed to delete goal");
    }
  }

  const activeGoals = goals.filter((g) => !g.isCompleted);
  const completedGoals = goals.filter((g) => g.isCompleted);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Goals</h1>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger render={<Button />}>
              + Add Goal
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New Goal</DialogTitle>
              </DialogHeader>
              <form onSubmit={addGoal} className="space-y-4">
                <div className="space-y-2">
                  <Label>Title</Label>
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Run a marathon" />
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Goal["category"])}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    {goalCategories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-4">
                  <div className="space-y-2 flex-1">
                    <Label>Target Value</Label>
                    <Input type="number" value={targetValue} onChange={(e) => setTargetValue(Number(e.target.value))} />
                  </div>
                  <div className="space-y-2 flex-1">
                    <Label>Unit</Label>
                    <Input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="e.g. km, books" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Target Date (optional)</Label>
                  <Input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
                </div>
                <Button type="submit" className="w-full">Add Goal</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {activeGoals.length === 0 && completedGoals.length === 0 && (
          <p className="text-center text-muted-foreground py-8">No goals yet. Set your first goal!</p>
        )}

        {activeGoals.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Active Goals</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {activeGoals.map((goal) => {
                const pct = goal.targetValue > 0 ? Math.min((goal.currentValue / goal.targetValue) * 100, 100) : 0;
                return (
                  <Card key={goal.id}>
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base">{goal.title}</CardTitle>
                        <Badge variant="secondary" className={`text-white ${categoryColors[goal.category]}`}>
                          {goal.category}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <span>{goal.currentValue} / {goal.targetValue} {goal.unit}</span>
                        <span>{Math.round(pct)}%</span>
                      </div>
                      <Progress value={pct} />
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          placeholder="Update progress"
                          className="flex-1"
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              const val = Number((e.target as HTMLInputElement).value);
                              if (val > 0) {
                                updateProgress(goal.id, goal.currentValue + val);
                                (e.target as HTMLInputElement).value = "";
                              }
                            }
                          }}
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteGoal(goal.id)}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          ✕
                        </Button>
                      </div>
                      {goal.targetDate && (
                        <p className="text-xs text-muted-foreground">Target: {goal.targetDate}</p>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {completedGoals.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-emerald-500">Completed Goals</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {completedGoals.map((goal) => (
                <Card key={goal.id} className="opacity-75">
                  <CardContent className="flex items-center gap-3 py-4">
                    <span className="text-2xl">🏆</span>
                    <div className="flex-1">
                      <p className="font-medium">{goal.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {goal.targetValue} {goal.unit} achieved
                      </p>
                    </div>
                    <Badge variant="secondary" className={`text-white ${categoryColors[goal.category]}`}>
                      {goal.category}
                    </Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
