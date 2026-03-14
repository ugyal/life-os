"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { AppShell } from "@/components/layout/AppShell";
import { subscribeToCollection, setDocument } from "@/lib/firestore";
import { where, orderBy } from "firebase/firestore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { Task, Habit, HabitCompletion, RoutineCompletion, DeepWorkSession, Expense, DopamineCompletion } from "@/lib/types";
import { getTodayString, calculateStreak, getDateString } from "@/lib/date-utils";
import { calculateDailyScore } from "@/lib/scoring";

export default function DashboardPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [habitCompletions, setHabitCompletions] = useState<HabitCompletion[]>([]);
  const [allHabitCompletions, setAllHabitCompletions] = useState<HabitCompletion[]>([]);
  const [routineCompletions, setRoutineCompletions] = useState<RoutineCompletion[]>([]);
  const [sessions, setSessions] = useState<DeepWorkSession[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [dopamineCompletions, setDopamineCompletions] = useState<DopamineCompletion[]>([]);
  const [routineCount, setRoutineCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const today = getTodayString();

  useEffect(() => {
    if (!user) return;
    const unsubs: (() => void)[] = [];

    unsubs.push(subscribeToCollection(user.uid, "tasks", (docs) => setTasks(docs as Task[])));
    unsubs.push(subscribeToCollection(user.uid, "habits", (docs) => setHabits(docs as Habit[]), where("isActive", "==", true)));
    unsubs.push(subscribeToCollection(user.uid, "habitCompletions", (docs) => setHabitCompletions(docs as HabitCompletion[]), where("completedDate", "==", today)));
    unsubs.push(subscribeToCollection(user.uid, "habitCompletions", (docs) => setAllHabitCompletions(docs as HabitCompletion[])));
    unsubs.push(subscribeToCollection(user.uid, "routineCompletions", (docs) => setRoutineCompletions(docs as RoutineCompletion[]), where("completedDate", "==", today)));
    unsubs.push(subscribeToCollection(user.uid, "deepWorkSessions", (docs) => setSessions(docs as DeepWorkSession[]), orderBy("createdAt", "desc")));
    unsubs.push(subscribeToCollection(user.uid, "expenses", (docs) => setExpenses(docs as Expense[]), where("expenseDate", "==", today)));
    unsubs.push(subscribeToCollection(user.uid, "dopamineCompletions", (docs) => setDopamineCompletions(docs as DopamineCompletion[]), where("completedDate", "==", today)));
    unsubs.push(subscribeToCollection(user.uid, "routines", (docs) => {
      setRoutineCount(docs.filter((d: Record<string, unknown>) => d.isActive).length);
      setLoading(false);
    }, where("isActive", "==", true)));

    return () => unsubs.forEach((u) => u());
  }, [user, today]);

  const completedHabitsData = habits
    .filter((h) => habitCompletions.some((c) => c.habitId === h.id))
    .map((h) => ({ name: h.name, scoreValue: h.scoreValue }));

  const todayFocusMinutes = sessions
    .filter((s) => {
      if (!s.createdAt) return false;
      const d = s.createdAt.toDate?.() ?? new Date();
      return getDateString(d) === today;
    })
    .reduce((sum, s) => sum + (s.durationMinutes ?? 0), 0);

  const completedTasksToday = tasks.filter((t) => {
    if (!t.isCompleted || !t.completedAt) return false;
    const d = t.completedAt.toDate?.() ?? new Date();
    return getDateString(d) === today;
  }).length;

  const score = calculateDailyScore(
    completedHabitsData,
    routineCompletions.length,
    routineCount,
    todayFocusMinutes,
    completedTasksToday,
    dopamineCompletions.length
  );

  useEffect(() => {
    if (!user || loading) return;
    setDocument(user.uid, "dailyScores", today, {
      totalScore: score.totalScore,
      breakdown: score.breakdown,
    });
  }, [user, today, score.totalScore, loading]);

  const topStreaks = habits
    .map((h) => {
      const dates = allHabitCompletions
        .filter((c) => c.habitId === h.id)
        .map((c) => c.completedDate);
      return { name: h.name, icon: h.icon, streak: calculateStreak(dates) };
    })
    .filter((s) => s.streak > 0)
    .sort((a, b) => b.streak - a.streak)
    .slice(0, 5);

  const todaySpent = expenses.reduce((sum, e) => sum + e.amount, 0);
  const activeTasks = tasks.filter((t) => !t.isCompleted).length;

  if (loading) {
    return (
      <AppShell>
        <div className="space-y-6">
          <Skeleton className="h-8 w-48" />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-28" />
            ))}
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Life Dashboard</h1>
          <p className="text-muted-foreground">
            {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
          </p>
        </div>

        <Card className="border-emerald-500/30 bg-emerald-500/5">
          <CardContent className="flex items-center gap-6 py-6">
            <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center rounded-full border-4 border-emerald-500">
              <span className="text-2xl font-bold text-emerald-500">{score.totalScore}</span>
            </div>
            <div className="flex-1">
              <p className="text-lg font-semibold">Productivity Score</p>
              <div className="flex flex-wrap gap-2 mt-2">
                {Object.entries(score.breakdown).map(([key, val]) => (
                  <span key={key} className="text-xs bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded">
                    {key}: +{val}
                  </span>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <Link href="/tasks">
            <Card className="hover:border-foreground/20 transition-colors cursor-pointer">
              <CardContent className="pt-6 text-center">
                <p className="text-2xl font-bold">{activeTasks}</p>
                <p className="text-xs text-muted-foreground">Active Tasks</p>
              </CardContent>
            </Card>
          </Link>
          <Link href="/habits">
            <Card className="hover:border-foreground/20 transition-colors cursor-pointer">
              <CardContent className="pt-6 text-center">
                <p className="text-2xl font-bold text-emerald-500">
                  {habitCompletions.length}/{habits.length}
                </p>
                <p className="text-xs text-muted-foreground">Habits Done</p>
              </CardContent>
            </Card>
          </Link>
          <Link href="/focus">
            <Card className="hover:border-foreground/20 transition-colors cursor-pointer">
              <CardContent className="pt-6 text-center">
                <p className="text-2xl font-bold text-blue-500">
                  {(todayFocusMinutes / 60).toFixed(1)}h
                </p>
                <p className="text-xs text-muted-foreground">Deep Work</p>
              </CardContent>
            </Card>
          </Link>
          <Link href="/budget">
            <Card className="hover:border-foreground/20 transition-colors cursor-pointer">
              <CardContent className="pt-6 text-center">
                <p className="text-2xl font-bold text-amber-500">
                  ${todaySpent.toFixed(0)}
                </p>
                <p className="text-xs text-muted-foreground">Spent Today</p>
              </CardContent>
            </Card>
          </Link>
        </div>

        {routineCount > 0 && (
          <Link href="/routines">
            <Card className="hover:border-foreground/20 transition-colors cursor-pointer">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Daily Routines</span>
                  <span className="text-sm text-muted-foreground">
                    {routineCompletions.length}/{routineCount}
                  </span>
                </div>
                <Progress value={routineCount > 0 ? (routineCompletions.length / routineCount) * 100 : 0} />
              </CardContent>
            </Card>
          </Link>
        )}

        {topStreaks.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Top Streaks</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {topStreaks.map((s) => (
                  <div key={s.name} className="flex items-center justify-between">
                    <span className="text-sm">{s.icon} {s.name}</span>
                    <span className="text-sm font-medium text-amber-500">
                      {s.streak} days
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Link href="/focus">
              <Button variant="outline" size="sm">Start Focus</Button>
            </Link>
            <Link href="/budget">
              <Button variant="outline" size="sm">Add Expense</Button>
            </Link>
            <Link href="/tasks">
              <Button variant="outline" size="sm">Add Task</Button>
            </Link>
            <Link href="/reflect">
              <Button variant="outline" size="sm">Reflect</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
