import { Router } from "express";
import { db } from "@workspace/db";
import { candidatesTable, activityTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { broadcast } from "../notifications";
import {
  ListCandidatesQueryParams,
  CreateCandidateBody,
  GetCandidateParams,
  UpdateCandidateParams,
  UpdateCandidateBody,
  DeleteCandidateParams,
  UploadResumeParams,
  UploadResumeBody,
} from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";
import mammoth from "mammoth";
import pdfParse from "pdf-parse/lib/pdf-parse.js";

const router = Router();

async function extractTextFromFile(fileName: string, buffer: Buffer): Promise<string> {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".pdf")) {
    const result = await pdfParse(buffer);
    return result.text;
  }
  if (lower.endsWith(".docx") || lower.endsWith(".doc")) {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }
  return buffer.toString("utf-8");
}

interface ResumeParseResult {
  summary: string;
  skills: string[];
  experience: number;
  education: string[];
  certifications: string[];
  projects: string[];
  technologies: string[];
}

async function parseResumeWithAI(text: string): Promise<ResumeParseResult> {
  const prompt = `You are a resume parser. Extract information from the resume text below and return ONLY a valid JSON object — no markdown, no explanation.

Extract exactly what is present in the resume. If a section doesn't exist (e.g. no certifications), return an empty array for it. Do not invent or hallucinate information that isn't in the resume.

Return this JSON shape:
{
  "summary": "2-3 sentence professional summary based on the resume content",
  "skills": ["skill1", "skill2", ...],
  "experience": <total years of experience as a number, estimate from dates>,
  "education": ["Degree - Institution - Year", ...],
  "certifications": ["Certification name", ...],
  "projects": ["Project name - brief description", ...],
  "technologies": ["tech1", "tech2", ...]
}

Resume text:
${text.slice(0, 8000)}`;

  const response = await openai.chat.completions.create({
    model: "gpt-5-mini",
    max_completion_tokens: 1500,
    messages: [{ role: "user", content: prompt }],
  });

  const content = response.choices[0]?.message?.content ?? "{}";

  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("No JSON in AI response");

  const parsed = JSON.parse(jsonMatch[0]) as Partial<ResumeParseResult>;

  return {
    summary: parsed.summary ?? "",
    skills: Array.isArray(parsed.skills) ? parsed.skills : [],
    experience: typeof parsed.experience === "number" ? parsed.experience : 0,
    education: Array.isArray(parsed.education) ? parsed.education : [],
    certifications: Array.isArray(parsed.certifications) ? parsed.certifications : [],
    projects: Array.isArray(parsed.projects) ? parsed.projects : [],
    technologies: Array.isArray(parsed.technologies) ? parsed.technologies : [],
  };
}

router.get("/candidates", async (req, res) => {
  const query = ListCandidatesQueryParams.safeParse(req.query);
  if (!query.success) {
    return res.status(400).json({ error: "Invalid query params" });
  }

  const { search, status } = query.data;

  let candidates = await db.select().from(candidatesTable).orderBy(candidatesTable.createdAt);

  if (search) {
    candidates = candidates.filter(
      (c) =>
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.email.toLowerCase().includes(search.toLowerCase())
    );
  }

  if (status) {
    candidates = candidates.filter((c) => c.status === status);
  }

  return res.json(
    candidates.map((c) => ({
      ...c,
      skills: c.skills ?? [],
      createdAt: c.createdAt.toISOString(),
    }))
  );
});

router.post("/candidates", async (req, res) => {
  const body = CreateCandidateBody.safeParse(req.body);
  if (!body.success) {
    return res.status(400).json({ error: "Invalid body" });
  }

  const [candidate] = await db
    .insert(candidatesTable)
    .values({ ...body.data, skills: [] })
    .returning();

  await db.insert(activityTable).values({
    type: "candidate_registered",
    description: `New candidate registered`,
    candidateName: candidate.name,
  });

  return res.status(201).json({ ...candidate, skills: candidate.skills ?? [], createdAt: candidate.createdAt.toISOString() });
});

router.get("/candidates/:id", async (req, res) => {
  const params = GetCandidateParams.safeParse(req.params);
  if (!params.success) return res.status(400).json({ error: "Invalid id" });

  const [candidate] = await db.select().from(candidatesTable).where(eq(candidatesTable.id, params.data.id));
  if (!candidate) return res.status(404).json({ error: "Not found" });

  return res.json({ ...candidate, skills: candidate.skills ?? [], createdAt: candidate.createdAt.toISOString() });
});

router.patch("/candidates/:id", async (req, res) => {
  const params = UpdateCandidateParams.safeParse(req.params);
  const body = UpdateCandidateBody.safeParse(req.body);
  if (!params.success || !body.success) return res.status(400).json({ error: "Invalid input" });

  const [updated] = await db
    .update(candidatesTable)
    .set(body.data)
    .where(eq(candidatesTable.id, params.data.id))
    .returning();

  if (!updated) return res.status(404).json({ error: "Not found" });

  if (body.data.status === "shortlisted") {
    broadcast({
      type: "candidate_shortlisted",
      candidateName: updated.name,
      detail: `Shortlisted for ${updated.role ?? "a role"}`,
      timestamp: new Date().toISOString(),
      meta: { candidateId: updated.id },
    });
  }

  return res.json({ ...updated, skills: updated.skills ?? [], createdAt: updated.createdAt.toISOString() });
});

router.delete("/candidates/:id", async (req, res) => {
  const params = DeleteCandidateParams.safeParse(req.params);
  if (!params.success) return res.status(400).json({ error: "Invalid id" });

  await db.delete(candidatesTable).where(eq(candidatesTable.id, params.data.id));

  return res.status(204).send();
});

router.post("/candidates/:id/resume", async (req, res) => {
  const params = UploadResumeParams.safeParse(req.params);
  const body = UploadResumeBody.safeParse(req.body);
  if (!params.success || !body.success) return res.status(400).json({ error: "Invalid input" });

  const buffer = Buffer.from(body.data.fileContent, "base64");

  let resumeText: string;
  try {
    resumeText = await extractTextFromFile(body.data.fileName, buffer);
  } catch (err) {
    req.log.error({ err }, "Failed to extract text from resume");
    return res.status(422).json({ error: "Could not read file contents. Please upload a valid PDF or DOCX." });
  }

  if (!resumeText.trim()) {
    return res.status(422).json({ error: "Resume appears to be empty or unreadable." });
  }

  let parsed: ResumeParseResult;
  try {
    parsed = await parseResumeWithAI(resumeText);
  } catch (err) {
    req.log.error({ err }, "AI resume parsing failed");
    return res.status(500).json({ error: "AI parsing failed. Please try again." });
  }

  await db
    .update(candidatesTable)
    .set({
      skills: parsed.skills.length > 0 ? parsed.skills : parsed.technologies,
      resumeUrl: `/resumes/${body.data.fileName}`,
      experience: parsed.experience,
      status: "active",
    })
    .where(eq(candidatesTable.id, params.data.id));

  await db.insert(activityTable).values({
    type: "resume_uploaded",
    description: `Resume uploaded and parsed`,
    candidateName: null,
  });

  return res.json(parsed);
});

export default router;
