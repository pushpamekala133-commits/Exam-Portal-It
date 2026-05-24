import { Router } from "express";
import { db } from "@workspace/db";
import { assessmentsTable, candidatesTable, jobsTable, questionsTable, activityTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { broadcast } from "../notifications";
import {
  ListAssessmentsQueryParams,
  CreateAssessmentBody,
  GetAssessmentParams,
  UpdateAssessmentParams,
  UpdateAssessmentBody,
  SubmitAssessmentParams,
  SubmitAssessmentBody,
  GetAssessmentResultParams,
} from "@workspace/api-zod";

const router = Router();

function toISO(d: Date | null): string | null {
  return d ? d.toISOString() : null;
}

router.get("/assessments", async (req, res) => {
  const query = ListAssessmentsQueryParams.safeParse(req.query);
  if (!query.success) return res.status(400).json({ error: "Invalid query" });

  const all = await db.select().from(assessmentsTable).orderBy(assessmentsTable.createdAt);
  const candidates = await db.select().from(candidatesTable);
  const jobs = await db.select().from(jobsTable);

  const candidateMap = Object.fromEntries(candidates.map((c) => [c.id, c.name]));
  const jobMap = Object.fromEntries(jobs.map((j) => [j.id, j.title]));

  let results = all.map((a) => ({
    ...a,
    createdAt: a.createdAt.toISOString(),
    scheduledAt: toISO(a.scheduledAt),
    completedAt: toISO(a.completedAt),
    candidateName: candidateMap[a.candidateId] ?? null,
    jobTitle: jobMap[a.jobId] ?? null,
  }));

  if (query.data.candidateId) {
    results = results.filter((a) => a.candidateId === query.data.candidateId);
  }
  if (query.data.status) {
    results = results.filter((a) => a.status === query.data.status);
  }

  return res.json(results);
});

router.post("/assessments", async (req, res) => {
  const body = CreateAssessmentBody.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "Invalid body" });

  const [assessment] = await db
    .insert(assessmentsTable)
    .values({
      candidateId: body.data.candidateId,
      jobId: body.data.jobId,
      roundType: body.data.roundType,
      duration: body.data.duration ?? 60,
      scheduledAt: body.data.scheduledAt ? new Date(body.data.scheduledAt) : null,
    })
    .returning();

  const [candidate] = await db.select().from(candidatesTable).where(eq(candidatesTable.id, body.data.candidateId));
  const [job] = await db.select().from(jobsTable).where(eq(jobsTable.id, body.data.jobId));

  await db.insert(activityTable).values({
    type: "assessment_scheduled",
    description: `Assessment scheduled for ${body.data.roundType} round`,
    candidateName: candidate?.name ?? null,
  });

  return res.status(201).json({
    ...assessment,
    createdAt: assessment.createdAt.toISOString(),
    scheduledAt: toISO(assessment.scheduledAt),
    completedAt: toISO(assessment.completedAt),
    candidateName: candidate?.name ?? null,
    jobTitle: job?.title ?? null,
  });
});

router.get("/assessments/:id", async (req, res) => {
  const params = GetAssessmentParams.safeParse(req.params);
  if (!params.success) return res.status(400).json({ error: "Invalid id" });

  const [assessment] = await db.select().from(assessmentsTable).where(eq(assessmentsTable.id, params.data.id));
  if (!assessment) return res.status(404).json({ error: "Not found" });

  const questions = await db.select().from(questionsTable).where(eq(questionsTable.assessmentId, params.data.id));
  const [candidate] = await db.select().from(candidatesTable).where(eq(candidatesTable.id, assessment.candidateId));
  const [job] = await db.select().from(jobsTable).where(eq(jobsTable.id, assessment.jobId));

  return res.json({
    ...assessment,
    createdAt: assessment.createdAt.toISOString(),
    scheduledAt: toISO(assessment.scheduledAt),
    completedAt: toISO(assessment.completedAt),
    candidateName: candidate?.name ?? null,
    jobTitle: job?.title ?? null,
    questions: questions.map((q) => ({
      ...q,
      options: q.options ?? [],
    })),
  });
});

router.patch("/assessments/:id", async (req, res) => {
  const params = UpdateAssessmentParams.safeParse(req.params);
  const body = UpdateAssessmentBody.safeParse(req.body);
  if (!params.success || !body.success) return res.status(400).json({ error: "Invalid input" });

  const [updated] = await db
    .update(assessmentsTable)
    .set(body.data)
    .where(eq(assessmentsTable.id, params.data.id))
    .returning();

  if (!updated) return res.status(404).json({ error: "Not found" });

  return res.json({
    ...updated,
    createdAt: updated.createdAt.toISOString(),
    scheduledAt: toISO(updated.scheduledAt),
    completedAt: toISO(updated.completedAt),
    candidateName: null,
    jobTitle: null,
  });
});

router.post("/assessments/:id/submit", async (req, res) => {
  const params = SubmitAssessmentParams.safeParse(req.params);
  const body = SubmitAssessmentBody.safeParse(req.body);
  if (!params.success || !body.success) return res.status(400).json({ error: "Invalid input" });

  const questions = await db.select().from(questionsTable).where(eq(questionsTable.assessmentId, params.data.id));

  let correct = 0;
  const skillScores: Record<string, { correct: number; total: number }> = {};

  for (const question of questions) {
    const submitted = body.data.answers.find((a) => a.questionId === question.id);
    const topic = question.topic ?? "General";
    if (!skillScores[topic]) skillScores[topic] = { correct: 0, total: 0 };
    skillScores[topic].total++;

    if (submitted && question.correctAnswer && submitted.answer.toLowerCase().trim() === question.correctAnswer.toLowerCase().trim()) {
      correct++;
      skillScores[topic].correct++;
    }
  }

  const total = questions.length;
  const score = total > 0 ? Math.round((correct / total) * 100) : 0;
  const grade = score >= 90 ? "A+" : score >= 80 ? "A" : score >= 70 ? "B" : score >= 60 ? "C" : "D";

  const skillAnalysisData = Object.entries(skillScores).map(([skill, data]) => ({
    skill,
    correct: data.correct,
    total: data.total,
    score: data.correct * 10,
    maxScore: data.total * 10,
  }));

  await db
    .update(assessmentsTable)
    .set({ score, status: "completed", completedAt: new Date(), skillAnalysis: skillAnalysisData })
    .where(eq(assessmentsTable.id, params.data.id));

  const [assessment] = await db.select().from(assessmentsTable).where(eq(assessmentsTable.id, params.data.id));
  const [candidate] = await db.select().from(candidatesTable).where(eq(candidatesTable.id, assessment!.candidateId));

  await db.insert(activityTable).values({
    type: "assessment_completed",
    description: `Assessment completed with score ${score}%`,
    candidateName: candidate?.name ?? null,
  });

  broadcast({
    type: "assessment_submitted",
    candidateName: candidate?.name ?? "A candidate",
    detail: `Scored ${score}% (${grade}) on ${assessment?.roundType ?? "assessment"}`,
    timestamp: new Date().toISOString(),
    meta: { assessmentId: params.data.id, score, grade },
  });

  return res.json({
    assessmentId: params.data.id,
    score,
    totalQuestions: total,
    correctAnswers: correct,
    grade,
    skillAnalysis: Object.entries(skillScores).map(([skill, data]) => ({
      skill,
      score: data.correct * 10,
      maxScore: data.total * 10,
    })),
    recommendations: score < 60
      ? ["Review fundamentals", "Practice coding problems", "Study system design"]
      : score < 80
      ? ["Improve advanced topics", "Work on edge cases", "Study best practices"]
      : ["Excellent performance", "Consider senior role", "Strong technical skills"],
    completedAt: new Date().toISOString(),
    timeSpent: null,
  });
});

router.get("/assessments/:id/result", async (req, res) => {
  const params = GetAssessmentResultParams.safeParse(req.params);
  if (!params.success) return res.status(400).json({ error: "Invalid id" });

  const [assessment] = await db.select().from(assessmentsTable).where(eq(assessmentsTable.id, params.data.id));
  if (!assessment) return res.status(404).json({ error: "Not found" });

  const questions = await db.select().from(questionsTable).where(eq(questionsTable.assessmentId, params.data.id));
  const total = questions.length;
  const score = assessment.score ?? 0;
  const correct = total > 0 ? Math.round((score / 100) * total) : 0;
  const grade = score >= 90 ? "A+" : score >= 80 ? "A" : score >= 70 ? "B" : score >= 60 ? "C" : "D";

  // Use stored per-topic skill analysis if available (saved on submit)
  type SkillRow = { skill: string; score: number; maxScore: number };
  let skillAnalysis: SkillRow[];
  if (Array.isArray(assessment.skillAnalysis) && assessment.skillAnalysis.length > 0) {
    skillAnalysis = (assessment.skillAnalysis as SkillRow[]).map((s) => ({
      skill: s.skill,
      score: s.score,
      maxScore: s.maxScore,
    }));
  } else {
    // Fallback for assessments submitted before this fix: show topics with 0 correct
    const topicGroups: Record<string, number> = {};
    for (const q of questions) {
      const topic = q.topic ?? "General";
      topicGroups[topic] = (topicGroups[topic] ?? 0) + 1;
    }
    skillAnalysis = Object.entries(topicGroups).map(([skill, count]) => ({
      skill,
      score: 0,
      maxScore: count * 10,
    }));
  }

  // Build score-aware recommendations
  const weakSkills = skillAnalysis.filter((s) => s.maxScore > 0 && s.score / s.maxScore < 0.5).map((s) => s.skill);
  const strongSkills = skillAnalysis.filter((s) => s.maxScore > 0 && s.score / s.maxScore >= 0.8).map((s) => s.skill);

  const recommendations =
    score >= 80
      ? [
          strongSkills.length > 0 ? `Strong performance in ${strongSkills.slice(0, 2).join(" and ")}` : "Excellent overall performance",
          "Ready for senior-level responsibilities",
          "Consider exploring system design and architecture topics",
        ]
      : score >= 60
      ? [
          weakSkills.length > 0 ? `Focus on improving ${weakSkills.slice(0, 2).join(" and ")}` : "Strengthen advanced concepts",
          "Practice more real-world problem-solving scenarios",
          "Review edge cases and best practices",
        ]
      : [
          weakSkills.length > 0 ? `Start by reviewing ${weakSkills.slice(0, 2).join(" and ")} fundamentals` : "Review core fundamentals",
          "Practice with more examples and hands-on exercises",
          "Consider additional study resources for weak areas",
        ];

  return res.json({
    assessmentId: params.data.id,
    score,
    totalQuestions: total,
    correctAnswers: correct,
    grade,
    skillAnalysis,
    recommendations,
    completedAt: toISO(assessment.completedAt),
    timeSpent: null,
  });
});

export default router;
