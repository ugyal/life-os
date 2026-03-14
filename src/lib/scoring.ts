interface ScoreBreakdown {
  [key: string]: number;
}

interface DailyScoreResult {
  totalScore: number;
  breakdown: ScoreBreakdown;
}

export function calculateDailyScore(
  completedHabits: { name: string; scoreValue: number }[],
  completedRoutines: number,
  totalRoutines: number,
  deepWorkMinutes: number,
  completedTasks: number,
  completedDopamine: number
): DailyScoreResult {
  const breakdown: ScoreBreakdown = {};

  completedHabits.forEach(h => {
    breakdown[h.name] = h.scoreValue;
  });

  if (totalRoutines > 0 && completedRoutines === totalRoutines) {
    breakdown["fullRoutine"] = 15;
  }

  const deepWorkPts = Math.floor(deepWorkMinutes / 60) * 20;
  if (deepWorkPts > 0) breakdown["deepWork"] = deepWorkPts;

  if (completedTasks > 0) breakdown["tasks"] = completedTasks * 5;

  if (completedDopamine > 0) breakdown["dopamine"] = completedDopamine * 10;

  const totalScore = Object.values(breakdown).reduce((a, b) => a + b, 0);
  return { totalScore, breakdown };
}
