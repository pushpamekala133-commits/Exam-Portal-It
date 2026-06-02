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

  const skillsList = candidateSkills.slice(0, 15).join(", ");

  const roundInstructions: Record<string, string> = {
    technical: `Generate a personalized technical assessment for a candidate applying for ${jobTitle}.
The candidate's skills are: ${skillsList}
Focus ONLY on the candidate's actual skills listed above. Do NOT generate generic questions.
- Core concepts from the candidate's specific technologies
- Problem-solving scenarios using their tech stack
- Architecture and design questions relevant to their skills
- Mix: 60% MCQ (4 options, 1 correct) and 40% scenario/subjective questions`,

    aptitude: `Generate aptitude and reasoning questions for a ${jobTitle} candidate.
- Logical reasoning and pattern recognition
- Quantitative aptitude (arithmetic, algebra, ratios, percentages)
- Verbal ability and comprehension
- All MCQ with exactly 4 options and one correct answer`,

    coding: `Generate coding challenges for a candidate with these skills: ${skillsList}
- Use the candidate's actual programming languages and frameworks
- Data structures and algorithms relevant to their stack
- Real-world implementation tasks they would face in the ${jobTitle} role
- All open-ended coding problems (no MCQ)`,

    hr: `Generate HR and behavioral questions for a ${jobTitle} candidate.
- Situational and behavioral questions (STAR method)
- Questions about their technical background: ${skillsList}
- Career motivation and goals
- 80% subjective, 20% scenario MCQ`,
  };

  const instruction = roundInstructions[roundType] ?? roundInstructions.technical;

  const systemPrompt = `You are an expert technical interviewer. You MUST respond with ONLY a raw JSON array — no markdown, no code fences, no explanation. Just the JSON array.`;

  const userPrompt = `${instruction}

Job Title: ${jobTitle}
Job Description: ${jobDescription.slice(0, 400)}
Candidate Skills: ${skillsList}

Generate exactly ${count} questions. ${difficultyInstruction}

IMPORTANT: Every question MUST be directly related to the candidate's specific skills (${skillsList}). Do NOT generate generic unrelated questions.

Return ONLY this JSON array:
[
  {
    "type": "mcq" | "subjective" | "coding" | "scenario",
    "questionText": "The full question text",
    "options": ["A", "B", "C", "D"],
    "correctAnswer": "The exact text of the correct option (MCQ only)",
    "difficulty": "easy" | "medium" | "hard",
    "topic": "Specific skill/topic this tests (e.g. 'Python Lists', 'React Hooks', 'SQL Joins')"
  }
]

Rules:
- MCQ must have exactly 4 options and correctAnswer matching one option exactly
- Non-MCQ must NOT include options or correctAnswer
- Topics must be from the candidate's actual skills: ${skillsList}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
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
