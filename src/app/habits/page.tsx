"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { AppShell } from "@/components/layout/AppShell";
import {
  addDocument,
  subscribeToCollection,
  removeDocument,
  setDocument,
  userCollection,
} from "@/lib/firestore";
import { deleteDoc, doc, getDocs, query, where, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Habit, HabitCompletion } from "@/lib/types";
import { getTodayString, calculateStreak, longestStreak } from "@/lib/date-utils";
import { toast } from "sonner";

export default function HabitsPage() {
  const { user } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [completions, setCompletions] = useState<HabitCompletion[]>([]);
  const [allCompletions, setAllCompletions] = useState<HabitCompletion[]>([]);
  const [newName, setNewName] = useState("");
  const [newIcon, setNewIcon] = useState("✅");
  const [newScore, setNewScore] = useState(10);
  const [dialogOpen, setDialogOpen] = useState(false);

  const today = getTodayString();

  useEffect(() => {
    if (!user) return;
    const unsub1 = subscribeToCollection(
      user.uid,
      "habits",
      (docs) => setHabits(docs as Habit[]),
      where("isActive", "==", true)
    );
    const unsub2 = subscribeToCollection(
      user.uid,
      "habitCompletions",
      (docs) => setCompletions(docs as HabitCompletion[]),
      where("completedDate", "==", today)
    );
    // Get all completions for streak calculation
    const unsub3 = subscribeToCollection(
      user.uid,
      "habitCompletions",
      (docs) => setAllCompletions(docs as HabitCompletion[])
    );
    return () => { unsub1(); unsub2(); unsub3(); };
  }, [user, today]);

  async function addHabit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !newName.trim()) return;
    try {
      await addDocument(user.uid, "habits", {
        name: newName.trim(),
        icon: newIcon,
        scoreValue: newScore,
        isActive: true,
      });
      setNewName("");
      setNewIcon("✅");
      setNewScore(10);
      setDialogOpen(false);
    } catch {
      toast.error("Failed to add habit");
    }
  }

  async function toggleHabit(habitId: string) {
    if (!user) return;
    const docId = `${habitId}_${today}`;
    const isCompleted = completions.some((c) => c.habitId === habitId);
    try {
      if (isCompleted) {
        await deleteDoc(doc(db, "users", user.uid, "habitCompletions", docId));
      } else {
        await setDocument(user.uid, "habitCompletions", docId, {
          habitId,
          completedDate: today,
        });
      }
    } catch {
      toast.error("Failed to update habit");
    }
  }

  async function deleteHabit(id: string) {
    if (!user) return;
    try {
      await removeDocument(user.uid, "habits", id);
    } catch {
      toast.error("Failed to delete habit");
    }
  }

  function getHabitStreak(habitId: string): number {
    const dates = allCompletions
      .filter((c) => c.habitId === habitId)
      .map((c) => c.completedDate);
    return calculateStreak(dates);
  }

  function getHabitLongestStreak(habitId: string): number {
    const dates = allCompletions
      .filter((c) => c.habitId === habitId)
      .map((c) => c.completedDate);
    return longestStreak(dates);
  }

  const completedCount = habits.filter((h) =>
    completions.some((c) => c.habitId === h.id)
  ).length;

  const totalScore = habits
    .filter((h) => completions.some((c) => c.habitId === h.id))
    .reduce((sum, h) => sum + h.scoreValue, 0);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Habits</h1>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger render={<Button />}>
              + Add Habit
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New Habit</DialogTitle>
              </DialogHeader>
              <form onSubmit={addHabit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Morning Workout"
                  />
                </div>
                <div className="flex gap-4">
                  <div className="space-y-2">
                    <Label>Icon (emoji)</Label>
                    <Input
                      value={newIcon}
                      onChange={(e) => setNewIcon(e.target.value)}
                      className="w-20"
                    />
                  </div>
                  <div className="space-y-2 flex-1">
                    <Label>Score Value</Label>
                    <Input
                      type="number"
                      value={newScore}
                      onChange={(e) => setNewScore(Number(e.target.value))}
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full">
                  Add Habit
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-3xl font-bold text-emerald-500">
                {completedCount}/{habits.length}
              </p>
              <p className="text-sm text-muted-foreground">Completed Today</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-3xl font-bold text-amber-500">{totalScore}</p>
              <p className="text-sm text-muted-foreground">Score Today</p>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-2">
          {habits.length === 0 && (
            <p className="text-center text-muted-foreground py-8">
              No habits yet. Add your first habit!
            </p>
          )}
          {habits.map((habit) => {
            const isCompleted = completions.some(
              (c) => c.habitId === habit.id
            );
            const streak = getHabitStreak(habit.id);
            const best = getHabitLongestStreak(habit.id);
            return (
              <Card key={habit.id}>
                <CardContent className="flex items-center gap-3 py-3">
                  <Checkbox
                    checked={isCompleted}
                    onCheckedChange={() => toggleHabit(habit.id)}
                  />
                  <span className="text-xl">{habit.icon}</span>
                  <div className="flex-1">
                    <p
                      className={
                        isCompleted
                          ? "line-through text-muted-foreground"
                          : ""
                      }
                    >
                      {habit.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      +{habit.scoreValue} pts
                      {streak > 0 && ` · 🔥 ${streak} day streak`}
                      {best > 0 && ` · Best: ${best}`}
                    </p>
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
