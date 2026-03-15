"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { AppShell } from "@/components/layout/AppShell";
import {
  addDocument,
  subscribeToCollection,
  removeDocument,
} from "@/lib/firestore";
import { where, orderBy } from "firebase/firestore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { BudgetCategory, Expense, Income, Investment } from "@/lib/types";
import { getTodayString, getMonthPrefix, getLastDayOfMonth } from "@/lib/date-utils";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { toast } from "sonner";

const COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#06b6d4", "#84cc16"];

function exportToCSV(data: Record<string, unknown>[], filename: string) {
  if (data.length === 0) return;
  const headers = Object.keys(data[0]);
  const rows = data.map(row => headers.map(h => JSON.stringify(row[h] ?? "")).join(","));
  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function BudgetPage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<BudgetCategory[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [catDialogOpen, setCatDialogOpen] = useState(false);
  const [expDialogOpen, setExpDialogOpen] = useState(false);
  const [incDialogOpen, setIncDialogOpen] = useState(false);
  const [invDialogOpen, setInvDialogOpen] = useState(false);

  // Category form
  const [catName, setCatName] = useState("");
  const [catType, setCatType] = useState<BudgetCategory["type"]>("flexible");
  const [catLimit, setCatLimit] = useState(0);
  const [catIcon, setCatIcon] = useState("💰");

  // Expense form
  const [expAmount, setExpAmount] = useState(0);
  const [expCatId, setExpCatId] = useState("");
  const [expDesc, setExpDesc] = useState("");
  const [expDate, setExpDate] = useState(getTodayString());

  // Income form
  const [incAmount, setIncAmount] = useState(0);
  const [incSource, setIncSource] = useState("");
  const [incDate, setIncDate] = useState(getTodayString());

  // Investment form
  const [invName, setInvName] = useState("");
  const [invAmount, setInvAmount] = useState(0);
  const [invType, setInvType] = useState<Investment["type"]>("stocks");
  const [invPlatform, setInvPlatform] = useState("");
  const [invDate, setInvDate] = useState(getTodayString());

  const monthPrefix = getMonthPrefix();
  const lastDay = getLastDayOfMonth();

  useEffect(() => {
    if (!user) return;
    const unsub1 = subscribeToCollection(
      user.uid,
      "budgetCategories",
      (docs) => setCategories(docs as BudgetCategory[])
    );
    const unsub2 = subscribeToCollection(
      user.uid,
      "expenses",
      (docs) => setExpenses(docs as Expense[]),
      where("expenseDate", ">=", `${monthPrefix}-01`),
      where("expenseDate", "<=", lastDay),
      orderBy("expenseDate", "desc")
    );
    const unsub3 = subscribeToCollection(
      user.uid,
      "incomes",
      (docs) => setIncomes(docs as Income[]),
      where("incomeDate", ">=", `${monthPrefix}-01`),
      where("incomeDate", "<=", lastDay),
      orderBy("incomeDate", "desc")
    );
    const unsub4 = subscribeToCollection(
      user.uid,
      "investments",
      (docs) => setInvestments(docs as Investment[]),
      where("investedDate", ">=", `${monthPrefix}-01`),
      where("investedDate", "<=", lastDay),
      orderBy("investedDate", "desc")
    );
    return () => { unsub1(); unsub2(); unsub3(); unsub4(); };
  }, [user, monthPrefix, lastDay]);

  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !catName.trim()) return;
    try {
      await addDocument(user.uid, "budgetCategories", {
        name: catName.trim(),
        type: catType,
        monthlyLimit: catLimit,
        icon: catIcon,
        sortOrder: categories.length,
      });
      setCatName("");
      setCatLimit(0);
      setCatDialogOpen(false);
    } catch {
      toast.error("Failed to add category");
    }
  }

  async function addExpense(e: React.FormEvent) {
    e.preventDefault();
    if (!user || expAmount <= 0 || !expCatId) return;
    try {
      await addDocument(user.uid, "expenses", {
        categoryId: expCatId,
        amount: expAmount,
        description: expDesc,
        expenseDate: expDate,
      });
      setExpAmount(0);
      setExpDesc("");
      setExpDialogOpen(false);
    } catch {
      toast.error("Failed to add expense");
    }
  }

  async function deleteExpense(id: string) {
    if (!user) return;
    try {
      await removeDocument(user.uid, "expenses", id);
    } catch {
      toast.error("Failed to delete expense");
    }
  }

  async function addIncome(e: React.FormEvent) {
    e.preventDefault();
    if (!user || incAmount <= 0 || !incSource.trim()) return;
    try {
      await addDocument(user.uid, "incomes", {
        amount: incAmount,
        source: incSource.trim(),
        incomeDate: incDate,
      });
      setIncAmount(0);
      setIncSource("");
      setIncDialogOpen(false);
    } catch {
      toast.error("Failed to add income");
    }
  }

  async function deleteIncome(id: string) {
    if (!user) return;
    try {
      await removeDocument(user.uid, "incomes", id);
    } catch {
      toast.error("Failed to delete income");
    }
  }

  async function addInvestment(e: React.FormEvent) {
    e.preventDefault();
    if (!user || invAmount <= 0 || !invName.trim()) return;
    try {
      await addDocument(user.uid, "investments", {
        name: invName.trim(),
        amount: invAmount,
        type: invType,
        platform: invPlatform.trim(),
        investedDate: invDate,
      });
      setInvName("");
      setInvAmount(0);
      setInvPlatform("");
      setInvDialogOpen(false);
    } catch {
      toast.error("Failed to add investment");
    }
  }

  async function deleteInvestment(id: string) {
    if (!user) return;
    try {
      await removeDocument(user.uid, "investments", id);
    } catch {
      toast.error("Failed to delete investment");
    }
  }

  // Group expenses by category
  const spendingByCategory = categories.map((cat) => {
    const total = expenses
      .filter((e) => e.categoryId === cat.id)
      .reduce((sum, e) => sum + e.amount, 0);
    return { name: cat.name, icon: cat.icon, spent: total, limit: cat.monthlyLimit, id: cat.id };
  });

  const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalBudget = categories.reduce((sum, c) => sum + c.monthlyLimit, 0);
  const totalIncome = incomes.reduce((sum, i) => sum + i.amount, 0);
  const totalSaved = totalIncome - totalSpent;
  const totalInvested = investments.reduce((sum, i) => sum + i.amount, 0);

  const pieData = spendingByCategory
    .filter((s) => s.spent > 0)
    .map((s) => ({ name: s.name, value: s.spent }));

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Budget</h1>
          <div className="flex gap-2 flex-wrap">
            <Dialog open={catDialogOpen} onOpenChange={setCatDialogOpen}>
              <DialogTrigger render={<Button variant="outline" size="sm" />}>
                + Category
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>New Category</DialogTitle>
                </DialogHeader>
                <form onSubmit={addCategory} className="space-y-4">
                  <div className="space-y-2">
                    <Label>Name</Label>
                    <Input value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="e.g. Groceries" />
                  </div>
                  <div className="flex gap-4">
                    <div className="space-y-2">
                      <Label>Icon</Label>
                      <Input value={catIcon} onChange={(e) => setCatIcon(e.target.value)} className="w-20" />
                    </div>
                    <div className="space-y-2 flex-1">
                      <Label>Monthly Limit</Label>
                      <Input type="number" value={catLimit} onChange={(e) => setCatLimit(Number(e.target.value))} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Type</Label>
                    <select
                      value={catType}
                      onChange={(e) => setCatType(e.target.value as BudgetCategory["type"])}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="fixed">Fixed</option>
                      <option value="flexible">Flexible</option>
                      <option value="savings">Savings</option>
                    </select>
                  </div>
                  <Button type="submit" className="w-full">Add Category</Button>
                </form>
              </DialogContent>
            </Dialog>
            <Dialog open={expDialogOpen} onOpenChange={setExpDialogOpen}>
              <DialogTrigger render={<Button size="sm" />}>
                + Expense
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Expense</DialogTitle>
                </DialogHeader>
                <form onSubmit={addExpense} className="space-y-4">
                  <div className="space-y-2">
                    <Label>Category</Label>
                    <select
                      value={expCatId}
                      onChange={(e) => setExpCatId(e.target.value)}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="">Select category</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-4">
                    <div className="space-y-2 flex-1">
                      <Label>Amount</Label>
                      <Input type="number" step="0.01" value={expAmount} onChange={(e) => setExpAmount(Number(e.target.value))} />
                    </div>
                    <div className="space-y-2">
                      <Label>Date</Label>
                      <Input type="date" value={expDate} onChange={(e) => setExpDate(e.target.value)} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Input value={expDesc} onChange={(e) => setExpDesc(e.target.value)} placeholder="What was this for?" />
                  </div>
                  <Button type="submit" className="w-full">Add Expense</Button>
                </form>
              </DialogContent>
            </Dialog>
            <Dialog open={incDialogOpen} onOpenChange={setIncDialogOpen}>
              <DialogTrigger render={<Button variant="outline" size="sm" />}>
                + Income
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Income</DialogTitle>
                </DialogHeader>
                <form onSubmit={addIncome} className="space-y-4">
                  <div className="space-y-2">
                    <Label>Source</Label>
                    <Input value={incSource} onChange={(e) => setIncSource(e.target.value)} placeholder="e.g. Salary, Freelance" />
                  </div>
                  <div className="flex gap-4">
                    <div className="space-y-2 flex-1">
                      <Label>Amount</Label>
                      <Input type="number" step="0.01" value={incAmount} onChange={(e) => setIncAmount(Number(e.target.value))} />
                    </div>
                    <div className="space-y-2">
                      <Label>Date</Label>
                      <Input type="date" value={incDate} onChange={(e) => setIncDate(e.target.value)} />
                    </div>
                  </div>
                  <Button type="submit" className="w-full">Add Income</Button>
                </form>
              </DialogContent>
            </Dialog>
            <Dialog open={invDialogOpen} onOpenChange={setInvDialogOpen}>
              <DialogTrigger render={<Button variant="outline" size="sm" />}>
                + Investment
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Investment</DialogTitle>
                </DialogHeader>
                <form onSubmit={addInvestment} className="space-y-4">
                  <div className="space-y-2">
                    <Label>Name</Label>
                    <Input value={invName} onChange={(e) => setInvName(e.target.value)} placeholder="e.g. AAPL, Bitcoin, S&P 500" />
                  </div>
                  <div className="flex gap-4">
                    <div className="space-y-2 flex-1">
                      <Label>Amount</Label>
                      <Input type="number" step="0.01" value={invAmount} onChange={(e) => setInvAmount(Number(e.target.value))} />
                    </div>
                    <div className="space-y-2">
                      <Label>Type</Label>
                      <select
                        value={invType}
                        onChange={(e) => setInvType(e.target.value as Investment["type"])}
                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      >
                        <option value="stocks">Stocks</option>
                        <option value="crypto">Crypto</option>
                        <option value="mutual-funds">Mutual Funds</option>
                        <option value="real-estate">Real Estate</option>
                        <option value="fixed-deposit">Fixed Deposit</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <div className="space-y-2 flex-1">
                      <Label>Platform</Label>
                      <Input value={invPlatform} onChange={(e) => setInvPlatform(e.target.value)} placeholder="e.g. Zerodha, Coinbase" />
                    </div>
                    <div className="space-y-2">
                      <Label>Date</Label>
                      <Input type="date" value={invDate} onChange={(e) => setInvDate(e.target.value)} />
                    </div>
                  </div>
                  <Button type="submit" className="w-full">Add Investment</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-3xl font-bold text-blue-500">${totalIncome.toFixed(2)}</p>
              <p className="text-sm text-muted-foreground">Income This Month</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-3xl font-bold text-rose-500">${totalSpent.toFixed(2)}</p>
              <p className="text-sm text-muted-foreground">Spent This Month</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <p className={`text-3xl font-bold ${totalSaved >= 0 ? "text-emerald-500" : "text-rose-500"}`}>${totalSaved.toFixed(2)}</p>
              <p className="text-sm text-muted-foreground">Saved This Month</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-3xl font-bold text-violet-500">${totalInvested.toFixed(2)}</p>
              <p className="text-sm text-muted-foreground">Invested This Month</p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="overview">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="expenses">Expenses</TabsTrigger>
            <TabsTrigger value="income">Income</TabsTrigger>
            <TabsTrigger value="investments">Investments</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4 mt-4">
            {pieData.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Spending by Category</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                        {pieData.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            <div className="space-y-2">
              {spendingByCategory.map((cat) => {
                const pct = cat.limit > 0 ? Math.min((cat.spent / cat.limit) * 100, 100) : 0;
                const overBudget = cat.spent > cat.limit && cat.limit > 0;
                return (
                  <Card key={cat.id}>
                    <CardContent className="py-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium">{cat.icon} {cat.name}</span>
                        <span className={`text-sm ${overBudget ? "text-rose-500" : "text-muted-foreground"}`}>
                          ${cat.spent.toFixed(2)} / ${cat.limit.toFixed(2)}
                        </span>
                      </div>
                      <Progress value={pct} className={overBudget ? "[&>div]:bg-rose-500" : ""} />
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>

          <TabsContent value="expenses" className="space-y-2 mt-4">
            <div className="flex justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  exportToCSV(
                    expenses.map((e) => ({
                      date: e.expenseDate,
                      category: categories.find((c) => c.id === e.categoryId)?.name ?? "",
                      amount: e.amount,
                      description: e.description,
                    })),
                    `expenses-${monthPrefix}`
                  )
                }
              >
                Export CSV
              </Button>
            </div>
            {expenses.map((exp) => {
              const cat = categories.find((c) => c.id === exp.categoryId);
              return (
                <Card key={exp.id}>
                  <CardContent className="flex items-center gap-3 py-3">
                    <span className="text-xl">{cat?.icon ?? "💰"}</span>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{exp.description || cat?.name}</p>
                      <p className="text-xs text-muted-foreground">{exp.expenseDate}</p>
                    </div>
                    <span className="font-mono text-sm font-medium text-rose-500">
                      -${exp.amount.toFixed(2)}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteExpense(exp.id)}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      ✕
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
            {expenses.length === 0 && (
              <p className="text-center text-muted-foreground py-8">No expenses this month.</p>
            )}
          </TabsContent>

          <TabsContent value="income" className="space-y-2 mt-4">
            {incomes.map((inc) => (
              <Card key={inc.id}>
                <CardContent className="flex items-center gap-3 py-3">
                  <span className="text-xl">💵</span>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{inc.source}</p>
                    <p className="text-xs text-muted-foreground">{inc.incomeDate}</p>
                  </div>
                  <span className="font-mono text-sm font-medium text-emerald-500">
                    +${inc.amount.toFixed(2)}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteIncome(inc.id)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    ✕
                  </Button>
                </CardContent>
              </Card>
            ))}
            {incomes.length === 0 && (
              <p className="text-center text-muted-foreground py-8">No income recorded this month.</p>
            )}
          </TabsContent>

          <TabsContent value="investments" className="space-y-2 mt-4">
            {investments.map((inv) => {
              const typeLabels: Record<Investment["type"], string> = {
                stocks: "📈 Stocks",
                crypto: "🪙 Crypto",
                "mutual-funds": "📊 Mutual Funds",
                "real-estate": "🏠 Real Estate",
                "fixed-deposit": "🏦 Fixed Deposit",
                other: "💼 Other",
              };
              return (
                <Card key={inv.id}>
                  <CardContent className="flex items-center gap-3 py-3">
                    <div className="flex-1">
                      <p className="text-sm font-medium">{inv.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {typeLabels[inv.type]} {inv.platform && `· ${inv.platform}`} · {inv.investedDate}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-medium text-violet-500">
                      ${inv.amount.toFixed(2)}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteInvestment(inv.id)}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      ✕
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
            {investments.length === 0 && (
              <p className="text-center text-muted-foreground py-8">No investments recorded this month.</p>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
