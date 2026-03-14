"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { AppShell } from "@/components/layout/AppShell";
import {
  addDocument,
  subscribeToCollection,
  removeDocument,
  setDocument,
} from "@/lib/firestore";
import { deleteDoc, doc, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { DopamineHabit, DopamineCompletion } from "@/lib/types";
import { getTodayString, calculateStreak } from "@/lib/date-utils";
import { toast } from "sonner";

export default function DopaminePage() {
  const { user } = useAuth();
  const [habits, setHabits] = useState<DopamineHabit[]>([]);
  const [completions, setCompletions] = useState<DopamineCompletion[]>([]);
  const [allCompletions, setAllCompletions] = useState<DopamineCompletion[]>([]);
  const [newName, setNewName] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const today = getTodayString();

  useEffect(() => {
    if (!user) return;
    const unsub1 = subscribeToCollection(
      user.uid,
      "dopamineHabits",
      (docs) => setHabits(docs as DopamineHabit[]),
      where("isActive", "==", true)
    );
    const unsub2 = subscribeToCollection(
      user.uid,
      "dopamineCompletions",
      (docs) => setCompletions(docs as DopamineCompletion[]),
      where("completedDate", "==", today)
    );
    const unsub3 = subscribeToCollection(
      user.uid,
      "dopamineCompletions",
      (docs) => setAllCompletions(docs as DopamineCompletion[])
    );
    return () => { unsub1(); unsub2(); unsub3(); };
  }, [user, today]);

  async function addHabit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !newName.trim()) return;
    try {
      await addDocument(user.uid, "dopamineHabits", {
        name: newName.trim(),
        isActive: true,
      });
      setNewName("");
      setDialogOpen(false);
    } catch {
      toast.error("Failed to add discipline");
    }
  }

  async function toggleHabit(habitId: string) {
    if (!user) return;
    const docId = `${habitId}_${today}`;
    const isCompleted = completions.some((c) => c.dopamineHabitId === habitId);
    try {
      if (isCompleted) {
        await deleteDoc(doc(db, "users", user.uid, "dopamineCompletions", docId));
      } else {
        await setDocument(user.uid, "dopamineCompletions", docId, {
          dopamineHabitId: habitId,
          completedDate: today,
        });
      }
    } catch {
      toast.error("Failed to update discipline");
    }
  }

  async function deleteHabit(id: string) {
    if (!user) return;
    try {
      await removeDocument(user.uid, "dopamineHabits", id);
    } catch {
      toast.error("Failed to delete discipline");
    }
  }

  function getStreak(habitId: string): number {
    const dates = allCompletions
      .filter((c) => c.dopamineHabitId === habitId)
      .map((c) => c.completedDate);
    return calculateStreak(dates);
  }

  const completedCount = habits.filter((h) =>
    completions.some((c) => c.dopamineHabitId === h.id)
  ).length;

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Dopamine Control</h1>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger render={<Button />}>
              + Add Discipline
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New Dopamine Discipline</DialogTitle>
              </DialogHeader>
              <form onSubmit={addHabit} className="space-y-4">
                <div className="space-y-2">
                  <Label>What will you avoid?</Label>
                  <Input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. No social media scrolling"
                  />
                </div>
                <Button type="submit" className="w-full">
                  Add Discipline
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-3xl font-bold text-emerald-500">
              {completedCount}/{habits.length}
            </p>
            <p className="text-sm text-muted-foreground">Disciplines Maintained Today</p>
          </CardContent>
        </Card>

        <div className="space-y-2">
          {habits.length === 0 && (
            <p className="text-center text-muted-foreground py-8">
              No dopamine disciplines yet. Add what you want to control!
            </p>
          )}
          {habits.map((habit) => {
            const isCompleted = completions.some(
              (c) => c.dopamineHabitId === habit.id
            );
            const streak = getStreak(habit.id);
            return (
              <Card key={habit.id}>
                <CardContent className="flex items-center gap-3 py-3">
                  <Checkbox
                    checked={isCompleted}
                    onCheckedChange={() => toggleHabit(habit.id)}
                  />
                  <div className="flex-1">
                    <p className={isCompleted ? "line-through text-muted-foreground" : ""}>
                      {habit.name}
                    </p>
                    {streak > 0 && (
                      <p className="text-xs text-emerald-500">
                        🔥 {streak} day streak
                      </p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteHabit(habit.id)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    ✕
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
