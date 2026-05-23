import { Router } from "express";
import { db } from "@workspace/db";
import { candidatesTable, jobsTable, assessmentsTable, questionsTable, activityTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { GetCandidateStatsParams } from "@workspace/api-zod";

const router = Router();

router.get("/dashboard/stats", async (req, res) => {
  const candidates = await db.select().from(candidatesTable);
  const jobs = await db.select().from(jobsTable);
  const assessments = await db.select().from(assessmentsTable);

  const totalCandidates = candidates.length;
  const totalJobs = jobs.length;
  const totalAssessments = assessments.length;
  const completedAssessments = assessments.filter((a) => a.status === "completed").length;
  const shortlisted = candidates.filter((c) => c.status === "shortlisted").length;
  const completedWithScore = assessments.filter((a) => a.score !== null);
  const averageScore = completedWithScore.length > 0
    ? Math.round(completedWithScore.reduce((sum, a) => sum + (a.score ?? 0), 0) / completedWithScore.length)
    : 0;

  const roundCounts: Record<string, number> = {};
  for (const a of assessments) {
    roundCounts[a.roundType] = (roundCounts[a.roundType] ?? 0) + 1;
  }

  const now = new Date();
  const trend = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toISOString().split("T")[0];
    const count = assessments.filter((a) => a.createdAt.toISOString().startsWith(dateStr)).length;
    return { date: dateStr, count };
  });

  return res.json({
    totalCandidates,
    totalJobs,
    totalAssessments,
    completedAssessments,
    shortlisted,
    averageScore,
    assessmentsByRound: Object.entries(roundCounts).map(([round, count]) => ({ round, count })),
    recentTrend: trend,
  });
});

router.get("/dashboard/candidate-stats/:candidateId", async (req, res) => {
  const params = GetCandidateStatsParams.safeParse(req.params);
  if (!params.success) return res.status(400).json({ error: "Invalid id" });

  const assessments = await db
    .select()
    .from(assessmentsTable)
    .where(eq(assessmentsTable.candidateId, params.data.candidateId));

  const completed = assessments.filter((a) => a.status === "completed");
  const scores = completed.map((a) => a.score ?? 0);
  const averageScore = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  const bestScore = scores.length > 0 ? Math.max(...scores) : 0;

  const [candidate] = await db
    .select()
    .from(candidatesTable)
    .where(eq(candidatesTable.id, params.data.candidateId));

  const skills = candidate?.skills ?? [];
  const halfIdx = Math.floor(skills.length / 2);

  return res.json({
    totalAssessments: assessments.length,
    completedAssessments: completed.length,
    averageScore,
    bestScore,
    skillStrengths: skills.slice(0, halfIdx),
    skillGaps: skills.slice(halfIdx),
  });
});

router.get("/dashboard/recent-activity", async (req, res) => {
  const activities = await db
    .select()
    .from(activityTable)
    .orderBy(activityTable.timestamp);

  const sorted = activities.reverse().slice(0, 20);

  return res.json(
    sorted.map((a) => ({
      id: a.id,
      type: a.type,
      description: a.description,
      candidateName: a.candidateName ?? null,
      timestamp: a.timestamp.toISOString(),
    }))
  );
});

router.get("/dashboard/skill-breakdown", async (req, res) => {
  const candidates = await db.select().from(candidatesTable);

  const skillCounts: Record<string, number> = {};
  for (const c of candidates) {
    for (const skill of c.skills ?? []) {
      skillCounts[skill] = (skillCounts[skill] ?? 0) + 1;
    }
  }

  const sorted = Object.entries(skillCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([skill, count]) => ({ skill, count }));

  return res.json(sorted);
});

export default router;
