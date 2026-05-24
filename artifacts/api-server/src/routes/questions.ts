import { Router } from "express";
import { db } from "@workspace/db";
import { questionsTable, assessmentsTable, jobsTable, candidatesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { GenerateQuestionsBody, ListQuestionsQueryParams } from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";

const router = Router();

interface AIQuestion {
  type: string;
  questionText: string;
  options?: string[];
  correctAnswer?: string;
  difficulty: string;
  topic: string;
}

function extractQuestionsFromText(text: string): AIQuestion[] {
  const stripped = text.replace(/```(?:json)?/gi, "").trim();
  const start = stripped.indexOf("[");
  const end = stripped.lastIndexOf("]");
  if (start === -1 || end === -1 || end <= start) return [];
  try {
    const parsed = JSON.parse(stripped.slice(start, end + 1));
    if (!Array.isArray(parsed)) return [];
    return parsed as AIQuestion[];
  } catch {
    return [];
  }
}

async function generateQuestionsWithAI(
  jobTitle: string,
  jobDescription: string,
  requirements: string[],
  candidateSkills: string[],
  roundType: string,
  count: number,
  difficulty: string
): Promise<AIQuestion[]> {
  const difficultyInstruction =
    difficulty === "mixed"
      ? "Mix difficulties: roughly 30% easy, 50% medium, 20% hard."
      : `All questions should be ${difficulty} difficulty.`;

  const roundInstructions: Record<string, string> = {
    technical: `Generate technical interview questions for a ${jobTitle} role. Focus on:
- Core technical skills listed in the job requirements
- Problem-solving and architectural thinking
- Technologies and tools relevant to the role
- Mix of MCQ (60%) and subjective/scenario questions (40%)
- MCQ must have exactly 4 options with one correct answer`,

    aptitude: `Generate aptitude and reasoning questions for a ${jobTitle} candidate. Focus on:
- Logical reasoning and pattern recognition
- Quantitative aptitude (arithmetic, algebra, ratios, percentages)
- Verbal ability and comprehension
- Analytical problem-solving
- All MCQ with exactly 4 options and one correct answer`,

    coding: `Generate coding challenge questions for a ${jobTitle} role. Focus on:
- Data structures and algorithms relevant to the role
- Implementation tasks using skills from the job requirements
- Real-world coding scenarios the role would encounter
- All questions should be "coding" type with clear problem statements and examples
- No MCQ — only open-ended coding problems`,

    hr: `Generate HR and behavioral interview questions for a ${jobTitle} candidate. Focus on:
- Situational and behavioral questions (STAR method)
- Role-specific soft skills and culture fit
- Career motivation and goals relevant to the role
- Mix of subjective questions (80%) and a few MCQ scenario questions (20%)`,
  };

  const instruction = roundInstructions[roundType] ?? roundInstructions.technical;

  const systemPrompt = `You are an expert technical interviewer. You MUST respond with ONLY a raw JSON array — no markdown, no code fences, no explanation. Just the JSON array.`;

  const userPrompt = `${instruction}

Job Title: ${jobTitle}
Job Description: ${jobDescription.slice(0, 500)}
Key Requirements: ${requirements.slice(0, 8).join(", ")}
Candidate Skills: ${candidateSkills.slice(0, 10).join(", ")}

Generate exactly ${count} questions. ${difficultyInstruction}

Return ONLY this JSON array (no other text):
[
  {
    "type": "mcq" | "subjective" | "coding" | "scenario",
    "questionText": "The full question text",
    "options": ["A", "B", "C", "D"],
    "correctAnswer": "The exact text of the correct option (for MCQ only)",
    "difficulty": "easy" | "medium" | "hard",
    "topic": "The specific skill or topic this question tests (e.g. 'React Hooks', 'System Design', 'SQL Joins')"
  }
]

Rules:
- MCQ must always have "options" (exactly 4) and "correctAnswer" matching one option exactly
- Non-MCQ questions must NOT include "options" or "correctAnswer"
- Every question must be specific to the ${jobTitle} role — no generic questions
- Topics must reflect the actual job requirements and candidate skills`;

  const response = await openai.chat.completions.create({
    model: "gpt-5-mini",
    max_completion_tokens: 4000,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  });

  const content = response.choices[0]?.message?.content ?? "";
  return extractQuestionsFromText(content);
}

router.post("/questions/generate", async (req, res) => {
  const body = GenerateQuestionsBody.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "Invalid body" });

  const { assessmentId, skills, roundType, count, difficulty } = body.data;

  // Look up assessment → job and candidate
  const [assessment] = await db.select().from(assessmentsTable).where(eq(assessmentsTable.id, assessmentId));
  if (!assessment) return res.status(404).json({ error: "Assessment not found" });

  const [job] = await db.select().from(jobsTable).where(eq(jobsTable.id, assessment.jobId));
  const [candidate] = await db.select().from(candidatesTable).where(eq(candidatesTable.id, assessment.candidateId));

  const jobTitle = job?.title ?? "Software Engineer";
  const jobDescription = job?.description ?? "";
  const requirements = job?.requirements ?? [];
  const candidateSkills = (candidate?.skills?.length ?? 0) > 0 ? (candidate!.skills as string[]) : skills;

  let questions: AIQuestion[] = [];
  try {
    questions = await generateQuestionsWithAI(
      jobTitle,
      jobDescription,
      requirements,
      candidateSkills,
      roundType,
      count,
      difficulty ?? "mixed"
    );
  } catch (err) {
    req.log.error({ err }, "AI question generation failed");
    return res.status(500).json({ error: "Failed to generate questions. Please try again." });
  }

  if (questions.length === 0) {
    return res.status(500).json({ error: "AI did not return valid questions. Please try again." });
  }

  const inserted = await db
    .insert(questionsTable)
    .values(
      questions.map((q) => ({
        assessmentId,
        type: ["mcq", "subjective", "coding", "scenario"].includes(q.type) ? q.type : "subjective",
        difficulty: ["easy", "medium", "hard"].includes(q.difficulty) ? q.difficulty : "medium",
        questionText: q.questionText,
        options: Array.isArray(q.options) ? q.options : [],
        correctAnswer: q.correctAnswer ?? null,
        topic: q.topic ?? jobTitle,
        points: q.difficulty === "hard" ? 20 : q.difficulty === "medium" ? 15 : 10,
      }))
    )
    .returning();

  return res.json(
    inserted.map((q) => ({
      ...q,
      options: q.options ?? [],
    }))
  );
});

router.get("/questions", async (req, res) => {
  const query = ListQuestionsQueryParams.safeParse(req.query);
  if (!query.success) return res.status(400).json({ error: "Invalid query" });

  let questions;
  if (query.data.assessmentId) {
    questions = await db.select().from(questionsTable).where(eq(questionsTable.assessmentId, query.data.assessmentId));
  } else {
    questions = await db.select().from(questionsTable);
  }

  return res.json(questions.map((q) => ({ ...q, options: q.options ?? [] })));
});

export default router;
