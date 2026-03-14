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
import { updateDoc, Timestamp, where, orderBy } from "firebase/firestore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Task } from "@/lib/types";
import { toast } from "sonner";

const categories = ["general", "fitness", "business", "learning"] as const;
const categoryColors: Record<string, string> = {
  general: "bg-slate-500",
  fitness: "bg-emerald-500",
  business: "bg-blue-500",
  learning: "bg-amber-500",
};

export default function TasksPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Task["category"]>("general");

  useEffect(() => {
    if (!user) return;
    const unsub = subscribeToCollection(
      user.uid,
      "tasks",
      (docs) => setTasks(docs as Task[]),
      orderBy("createdAt", "desc")
    );
    return unsub;
  }, [user]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !title.trim()) return;
    try {
      await addDocument(user.uid, "tasks", {
        title: title.trim(),
        description: null,
        isCompleted: false,
        completedAt: null,
        category,
      });
      setTitle("");
    } catch {
      toast.error("Failed to add task");
    }
  }

  async function toggleTask(task: Task) {
    if (!user) return;
    try {
      const ref = userDoc(user.uid, "tasks", task.id);
      await updateDoc(ref, {
        isCompleted: !task.isCompleted,
        completedAt: !task.isCompleted ? Timestamp.now() : null,
      });
    } catch {
      toast.error("Failed to update task");
    }
  }

  async function deleteTask(id: string) {
    if (!user) return;
    try {
      await removeDocument(user.uid, "tasks", id);
    } catch {
      toast.error("Failed to delete task");
    }
  }

  const activeTasks = tasks.filter((t) => !t.isCompleted);
  const completedTasks = tasks.filter((t) => t.isCompleted);

  return (
    <AppShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Tasks</h1>

        <Card>
          <CardContent className="pt-6">
            <form onSubmit={handleAdd} className="flex gap-2">
              <Input
                placeholder="Add a new task..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="flex-1"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Task["category"])}
                className="rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <Button type="submit">Add</Button>
            </form>
          </CardContent>
        </Card>

        <Tabs defaultValue="active">
          <TabsList>
            <TabsTrigger value="active">
              Active ({activeTasks.length})
            </TabsTrigger>
            <TabsTrigger value="completed">
              Achievements ({completedTasks.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="space-y-2 mt-4">
            {activeTasks.length === 0 && (
              <p className="text-center text-muted-foreground py-8">
                No active tasks. Add one above!
              </p>
            )}
            {activeTasks.map((task) => (
              <Card key={task.id}>
                <CardContent className="flex items-center gap-3 py-3">
                  <Checkbox
                    checked={false}
                    onCheckedChange={() => toggleTask(task)}
                  />
                  <span className="flex-1">{task.title}</span>
                  <Badge
                    variant="secondary"
                    className={`text-white ${categoryColors[task.category]}`}
                  >
                    {task.category}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteTask(task.id)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    ✕
                  </Button>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="completed" className="space-y-2 mt-4">
            {completedTasks.length === 0 && (
              <p className="text-center text-muted-foreground py-8">
                No achievements yet. Complete some tasks!
              </p>
            )}
            {completedTasks.map((task) => (
              <Card key={task.id} className="opacity-75">
                <CardContent className="flex items-center gap-3 py-3">
                  <Checkbox
                    checked={true}
                    onCheckedChange={() => toggleTask(task)}
                  />
                  <span className="flex-1 line-through text-muted-foreground">
                    {task.title}
                  </span>
                  <Badge
                    variant="secondary"
                    className={`text-white ${categoryColors[task.category]}`}
                  >
                    {task.category}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteTask(task.id)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    ✕
                  </Button>
                </CardContent>
              </Card>
            ))}
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
