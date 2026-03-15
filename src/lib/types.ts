import { Timestamp } from "firebase/firestore";

export interface Task {
  id: string;
  title: string;
  description: string | null;
  isCompleted: boolean;
  completedAt: Timestamp | null;
  createdAt: Timestamp;
  category: "general" | "fitness" | "business" | "learning";
}

export interface Habit {
  id: string;
  name: string;
  icon: string;
  scoreValue: number;
  isActive: boolean;
  createdAt: Timestamp;
}

export interface HabitCompletion {
  id: string;
  habitId: string;
  completedDate: string;
  createdAt: Timestamp;
}

export interface Routine {
  id: string;
  name: string;
  scheduledTime: string;
  durationMinutes: number;
  sortOrder: number;
  isActive: boolean;
}

export interface RoutineCompletion {
  id: string;
  routineId: string;
  completedDate: string;
}

export interface DeepWorkSession {
  id: string;
  startedAt: Timestamp;
  endedAt: Timestamp | null;
  durationMinutes: number | null;
  label: string | null;
  createdAt: Timestamp;
}

export interface BudgetCategory {
  id: string;
  name: string;
  type: "fixed" | "flexible" | "savings";
  monthlyLimit: number;
  icon: string;
  sortOrder: number;
}

export interface Expense {
  id: string;
  categoryId: string;
  amount: number;
  description: string;
  expenseDate: string;
  createdAt: Timestamp;
}

export interface Savings {
  id: string;
  amount: number;
  note: string;
  savedDate: string;
  createdAt: Timestamp;
}

export interface Income {
  id: string;
  amount: number;
  source: string;
  incomeDate: string;
  createdAt: Timestamp;
}

export interface Investment {
  id: string;
  name: string;
  amount: number;
  type: "stocks" | "crypto" | "mutual-funds" | "real-estate" | "fixed-deposit" | "other";
  platform: string;
  investedDate: string;
  createdAt: Timestamp;
}

export interface Goal {
  id: string;
  title: string;
  category: "fitness" | "business" | "learning" | "financial" | "personal";
  targetValue: number;
  currentValue: number;
  unit: string;
  targetDate: string | null;
  isCompleted: boolean;
  createdAt: Timestamp;
}

export interface GoalMilestone {
  id: string;
  goalId: string;
  title: string;
  isCompleted: boolean;
  completedAt: Timestamp | null;
  sortOrder: number;
}

export interface WeeklyReflection {
  id: string;
  biggestWin: string;
  biggestMistake: string;
  improvement: string;
  gratitude: string;
  createdAt: Timestamp;
}

export interface DailyScore {
  id: string;
  totalScore: number;
  breakdown: Record<string, number>;
  createdAt: Timestamp;
}

export interface DopamineHabit {
  id: string;
  name: string;
  isActive: boolean;
  createdAt: Timestamp;
}

export interface DopamineCompletion {
  id: string;
  dopamineHabitId: string;
  completedDate: string;
}
