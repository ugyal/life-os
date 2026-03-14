"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "@/lib/auth-context";
import { AppShell } from "@/components/layout/AppShell";
import { addDocument, subscribeToCollection } from "@/lib/firestore";
import { where, orderBy, Timestamp } from "firebase/firestore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DeepWorkSession } from "@/lib/types";
import { getTodayString, getDateString, getDaysAgo } from "@/lib/date-utils";
import { toast } from "sonner";

export default function FocusPage() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<DeepWorkSession[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [label, setLabel] = useState("");
  const animRef = useRef<number>(0);

  const today = getTodayString();
  const weekAgo = getDaysAgo(7);

  useEffect(() => {
    if (!user) return;
    const unsub = subscribeToCollection(
      user.uid,
      "deepWorkSessions",
      (docs) => setSessions(docs as DeepWorkSession[]),
      orderBy("createdAt", "desc")
    );
    return unsub;
  }, [user]);

  const tick = useCallback(() => {
    if (startedAt) {
      setElapsed(Date.now() - startedAt);
    }
    animRef.current = requestAnimationFrame(tick);
  }, [startedAt]);

  useEffect(() => {
    if (isRunning) {
      animRef.current = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(animRef.current);
  }, [isRunning, tick]);

  function startTimer() {
    setStartedAt(Date.now());
    setElapsed(0);
    setIsRunning(true);
  }

  async function stopTimer() {
    if (!user || !startedAt) return;
    setIsRunning(false);
    cancelAnimationFrame(animRef.current);
    const durationMinutes = Math.round(elapsed / 60000);
    try {
      await addDocument(user.uid, "deepWorkSessions", {
        startedAt: Timestamp.fromMillis(startedAt),
        endedAt: Timestamp.now(),
        durationMinutes,
        label: label || null,
      });
      setStartedAt(null);
      setElapsed(0);
      setLabel("");
    } catch {
      toast.error("Failed to save focus session");
    }
  }

  function formatTime(ms: number): string {
    const totalSec = Math.floor(ms / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${h.toString().padStart(2, "0")}:${m
      .toString()
      .padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }

  const todayMinutes = sessions
    .filter((s) => {
      if (!s.createdAt) return false;
      const d = s.createdAt.toDate?.() ?? new Date();
      return getDateString(d) === today;
    })
    .reduce((sum, s) => sum + (s.durationMinutes ?? 0), 0);

  const weekMinutes = sessions
    .filter((s) => {
      if (!s.createdAt) return false;
      const d = s.createdAt.toDate?.() ?? new Date();
      return getDateString(d) >= weekAgo;
    })
    .reduce((sum, s) => sum + (s.durationMinutes ?? 0), 0);

  return (
    <AppShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Deep Work Timer</h1>

        <Card>
          <CardContent className="flex flex-col items-center gap-6 py-10">
            <div className="text-6xl font-mono font-bold tabular-nums">
              {formatTime(elapsed)}
            </div>
            {!isRunning && (
              <Input
                placeholder="What are you working on?"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="max-w-xs text-center"
              />
            )}
            <div className="flex gap-3">
              {!isRunning ? (
                <Button size="lg" onClick={startTimer} className="px-10">
                  Start Focus
                </Button>
              ) : (
                <Button
                  size="lg"
                  variant="destructive"
                  onClick={stopTimer}
                  className="px-10"
                >
                  Stop
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-4">
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-3xl font-bold text-emerald-500">
                {(todayMinutes / 60).toFixed(1)}h
              </p>
              <p className="text-sm text-muted-foreground">Today</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-3xl font-bold text-blue-500">
                {(weekMinutes / 60).toFixed(1)}h
              </p>
              <p className="text-sm text-muted-foreground">This Week</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Recent Sessions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {sessions.slice(0, 10).map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-lg bg-muted/50 px-4 py-2"
              >
                <div>
                  <p className="text-sm font-medium">
                    {s.label || "Untitled session"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {s.createdAt?.toDate?.()?.toLocaleDateString() ?? ""}
                  </p>
                </div>
                <span className="text-sm font-mono">
                  {s.durationMinutes ?? 0} min
                </span>
              </div>
            ))}
            {sessions.length === 0 && (
              <p className="text-center text-muted-foreground py-4">
                No sessions yet. Start your first focus session!
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
