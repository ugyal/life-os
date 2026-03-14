"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { AppShell } from "@/components/layout/AppShell";
import { setDocument, subscribeToCollection } from "@/lib/firestore";
import { orderBy } from "firebase/firestore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { WeeklyReflection } from "@/lib/types";
import { getMondayOfWeek } from "@/lib/date-utils";
import { toast } from "sonner";

const prompts = [
  { key: "biggestWin" as const, label: "Biggest Win", prompt: "What was your biggest win this week?" },
  { key: "biggestMistake" as const, label: "Biggest Mistake", prompt: "What was your biggest mistake or lesson?" },
  { key: "improvement" as const, label: "Improvement", prompt: "What will you improve next week?" },
  { key: "gratitude" as const, label: "Gratitude", prompt: "What are you grateful for?" },
];

export default function ReflectPage() {
  const { user } = useAuth();
  const [reflections, setReflections] = useState<WeeklyReflection[]>([]);
  const [form, setForm] = useState({
    biggestWin: "",
    biggestMistake: "",
    improvement: "",
    gratitude: "",
  });

  const weekId = getMondayOfWeek();

  useEffect(() => {
    if (!user) return;
    const unsub = subscribeToCollection(
      user.uid,
      "weeklyReflections",
      (docs) => {
        const typed = docs as WeeklyReflection[];
        setReflections(typed);
        const current = typed.find((r) => r.id === weekId);
        if (current) {
          setForm({
            biggestWin: current.biggestWin || "",
            biggestMistake: current.biggestMistake || "",
            improvement: current.improvement || "",
            gratitude: current.gratitude || "",
          });
        }
      }
    );
    return unsub;
  }, [user, weekId]);

  async function handleSave() {
    if (!user) return;
    try {
      await setDocument(user.uid, "weeklyReflections", weekId, form);
      toast.success("Reflection saved!");
    } catch {
      toast.error("Failed to save reflection");
    }
  }

  const pastReflections = reflections
    .filter((r) => r.id !== weekId)
    .sort((a, b) => b.id.localeCompare(a.id));

  return (
    <AppShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Weekly Reflection</h1>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Week of {weekId}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {prompts.map((p) => (
              <div key={p.key} className="space-y-2">
                <Label>{p.prompt}</Label>
                <Textarea
                  value={form[p.key]}
                  onChange={(e) => setForm({ ...form, [p.key]: e.target.value })}
                  placeholder={`Write your ${p.label.toLowerCase()}...`}
                  rows={3}
                />
              </div>
            ))}
            <Button onClick={handleSave} className="w-full">
              Save Reflection
            </Button>
          </CardContent>
        </Card>

        {pastReflections.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Past Reflections</h2>
            {pastReflections.map((r) => (
              <Card key={r.id}>
                <CardHeader>
                  <CardTitle className="text-sm text-muted-foreground">
                    Week of {r.id}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {prompts.map((p) => {
                    const val = r[p.key];
                    if (!val) return null;
                    return (
                      <div key={p.key}>
                        <p className="text-xs font-medium text-muted-foreground">{p.label}</p>
                        <p className="text-sm">{val}</p>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
