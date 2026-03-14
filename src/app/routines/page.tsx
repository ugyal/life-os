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
import { deleteDoc, doc, where, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Routine, RoutineCompletion } from "@/lib/types";
import { getTodayString } from "@/lib/date-utils";
import { toast } from "sonner";

export default function RoutinesPage() {
  const { user } = useAuth();
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [completions, setCompletions] = useState<RoutineCompletion[]>([]);
  const [newName, setNewName] = useState("");
  const [newTime, setNewTime] = useState("08:00");
  const [newDuration, setNewDuration] = useState(30);
  const [dialogOpen, setDialogOpen] = useState(false);

  const today = getTodayString();

  useEffect(() => {
    if (!user) return;
    const unsub1 = subscribeToCollection(
      user.uid,
      "routines",
      (docs) => setRoutines((docs as Routine[]).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))),
      where("isActive", "==", true)
    );
    const unsub2 = subscribeToCollection(
      user.uid,
      "routineCompletions",
      (docs) => setCompletions(docs as RoutineCompletion[]),
      where("completedDate", "==", today)
    );
    return () => { unsub1(); unsub2(); };
  }, [user, today]);

  async function addRoutine(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !newName.trim()) return;
    try {
      await addDocument(user.uid, "routines", {
        name: newName.trim(),
        scheduledTime: newTime,
        durationMinutes: newDuration,
        sortOrder: routines.length,
        isActive: true,
      });
      setNewName("");
      setNewTime("08:00");
      setNewDuration(30);
      setDialogOpen(false);
    } catch {
      toast.error("Failed to add routine");
    }
  }

  async function toggleRoutine(routineId: string) {
    if (!user) return;
    const docId = `${routineId}_${today}`;
    const isCompleted = completions.some((c) => c.routineId === routineId);
    try {
      if (isCompleted) {
        await deleteDoc(doc(db, "users", user.uid, "routineCompletions", docId));
      } else {
        await setDocument(user.uid, "routineCompletions", docId, {
          routineId,
          completedDate: today,
        });
      }
    } catch {
      toast.error("Failed to update routine");
    }
  }

  async function deleteRoutine(id: string) {
    if (!user) return;
    try {
      await removeDocument(user.uid, "routines", id);
    } catch {
      toast.error("Failed to delete routine");
    }
  }

  const completedCount = routines.filter((r) =>
    completions.some((c) => c.routineId === r.id)
  ).length;
  const progress = routines.length > 0 ? (completedCount / routines.length) * 100 : 0;

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Daily Routines</h1>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger render={<Button />}>
              + Add Routine
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New Routine</DialogTitle>
              </DialogHeader>
              <form onSubmit={addRoutine} className="space-y-4">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Morning Meditation"
                  />
                </div>
                <div className="flex gap-4">
                  <div className="space-y-2">
                    <Label>Time</Label>
                    <Input
                      type="time"
                      value={newTime}
                      onChange={(e) => setNewTime(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2 flex-1">
                    <Label>Duration (min)</Label>
                    <Input
                      type="number"
                      value={newDuration}
                      onChange={(e) => setNewDuration(Number(e.target.value))}
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full">
                  Add Routine
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">
                {completedCount} of {routines.length} completed
              </span>
              <span className="text-sm text-muted-foreground">
                {Math.round(progress)}%
              </span>
            </div>
            <Progress value={progress} />
          </CardContent>
        </Card>

        <div className="space-y-2">
          {routines.length === 0 && (
            <p className="text-center text-muted-foreground py-8">
              No routines yet. Add your daily routine!
            </p>
          )}
          {routines.map((routine) => {
            const isCompleted = completions.some(
              (c) => c.routineId === routine.id
            );
            return (
              <Card key={routine.id}>
                <CardContent className="flex items-center gap-3 py-3">
                  <Checkbox
                    checked={isCompleted}
                    onCheckedChange={() => toggleRoutine(routine.id)}
                  />
                  <div className="flex-1">
                    <p
                      className={
                        isCompleted
                          ? "line-through text-muted-foreground"
                          : ""
                      }
                    >
                      {routine.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {routine.scheduledTime} · {routine.durationMinutes} min
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteRoutine(routine.id)}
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
