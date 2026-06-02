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

const router = Router();

async function extractTextFromFile(fileName: string, buffer: Buffer): Promise<string> {
  const lower = fileName.toLowerCase();

  if (lower.endsWith(".pdf")) {
    try {
      const { default: pdfParse } = await import("pdf-parse");
      const result = await pdfParse(buffer);
      if (result.text.trim()) return result.text;
    } catch {
      // fall through
    }
    return "";
  }

  if (lower.endsWith(".docx") || lower.endsWith(".doc")) {
    try {
      const result = await mammoth.extractRawText({ buffer });
      if (result.value.trim()) return result.value;
    } catch {
      // fall through
    }
    return "";
  }

  return buffer.toString("utf-8");
}

// Remove junk lines that appear at the top of poorly formatted resumes
function cleanResumeText(text: string): string {
  const junkPatterns = [
    /paste your photograph here/i,
    /^photo$/i,
    /^photograph$/i,
    /^image$/i,
    /^\s*$/,
  ];
  return text
    .split("\n")
    .filter((line) => !junkPatterns.some((p) => p.test(line.trim())))
    .join("\n")
    .trim();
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

function extractJsonFromText(text: string): Partial<ResumeParseResult> | null {
  const stripped = text.replace(/```(?:json)?/gi, "").trim();
  const start = stripped.indexOf("{");
  const end = stripped.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(stripped.slice(start, end + 1)) as Partial<ResumeParseResult>;
  } catch {
    return null;
  }
}

async function parseResumeWithAI(text: string): Promise<ResumeParseResult> {
  const cleaned = cleanResumeText(text);

  const systemPrompt = `You are an expert resume parser. You MUST respond with ONLY a raw JSON object — no markdown, no code fences, no explanation, no extra text. Just the JSON.`;

  const userPrompt = `You are given a resume. Extract ALL information and return ONLY valid JSON in this exact shape:
{"summary":"","skills":[],"experience":0,"education":[],"certifications":[],"projects":[],"technologies":[]}

STRICT RULES:
- summary: Write 2-3 sentences describing this person professionally — mention their degree/field, key technical skills, and career goal. NEVER copy their name, address, phone, email, or any placeholder text like "Paste Your Photograph Here". Write it as a third-person professional bio.
- skills: Search the ENTIRE resume text — skills section, projects section, coursework, descriptions — and list every technical skill, programming language, framework, library, tool, and soft skill you find. This array must NOT be empty if the resume mentions any technical content at all.
- experience: Number of years of paid work experience. Use 0 for freshers/students.
- education: Every education level found — Primary, Middle School, SSC/10th, HSC/Intermediate/12th, B.Tech/B.Sc/BCA/undergraduate, postgraduate. Format: "Level - Institution - Board/University - Year - Score".
- certifications: Only real certification/course names. Never include the word "CERTIFICATIONS" alone as an entry.
- projects: "Project Name - what it does"
- technologies: All tools, platforms, software mentioned

Resume:
${cleaned.slice(0, 8000)}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    max_completion_tokens: 2000,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  });

  const content = response.choices[0]?.message?.content ?? "";
  const parsed = extractJsonFromText(content);

  if (!parsed) {
    throw new Error(`Failed to parse AI response as JSON. Raw: ${content.slice(0, 300)}`);
  }

  // Filter out any summary that looks like an address or placeholder
  let summary = typeof parsed.summary === "string" ? parsed.summary : "";
  if (/paste your photograph|^\d+[-,]|^[A-Z][a-z]+ [A-Z][a-z]+,/.test(summary)) {
    summary = "";
  }

  return {
    summary,
    skills: Array.isArray(parsed.skills) ? parsed.skills.filter(Boolean) : [],
    experience: typeof parsed.experience === "number" ? parsed.experience : 0,
    education: Array.isArray(parsed.education) ? parsed.education.filter(Boolean) : [],
    certifications: Array.isArray(parsed.certifications)
      ? parsed.certifications.filter((c) => typeof c === "string" && c.toLowerCase().trim() !== "certifications")
      : [],
    projects: Array.isArray(parsed.projects) ? parsed.projects.filter(Boolean) : [],
    technologies: Array.isArray(parsed.technologies) ? parsed.technologies.filter(Boolean) : [],
  };
}

function fallbackParseResume(text: string): ResumeParseResult {
  const normalized = cleanResumeText(text).replace(/\r/g, "").trim();
  const lines = normalized.split("\n").map((line) => line.trim()).filter(Boolean);

  // Find career objective or summary section for the summary
  const objMatch = normalized.match(/(?:objective|summary|profile)[:\s]*([^\n]{30,})/i);
  const summary = objMatch ? objMatch[1].trim() : lines.slice(2, 4).join(" ").slice(0, 250);

  const extractList = (pattern: RegExp): string[] => {
    const match = normalized.match(pattern);
    if (!match?.[1]) return [];
    return match[1].split(/[,;|]/).map((item) => item.trim()).filter(Boolean).slice(0, 15);
  };

  const skills = extractList(/skills?[:\s]+([^\n]+)/i);
  const technologies = skills.length ? skills : extractList(/technologies?[:\s]+([^\n]+)/i);

  const education = [...normalized.matchAll(/(Bachelor(?:'s)?|Master(?:'s)?|MBA|Ph\.D|Associate|B\.Tech|B\.Sc|10th|12th|SSC|HSC|Intermediate|Primary|Middle).*?(?=\n|$)/gi)]
    .map((m) => m[0].trim())
    .slice(0, 8);

  const certifications = [...normalized.matchAll(/(?:Certified|Certificate|Certification|Course)[^\n]+/gi)]
    .map((m) => m[0].trim())
    .filter((c) => c.toLowerCase().trim() !== "certifications")
    .slice(0, 10);

  const projects = [...normalized.matchAll(/project[s]?:\s*([^\n]+)/gi)]
    .map((m) => m[1].trim())
    .slice(0, 5);

  return {
    summary: summary || "Resume uploaded successfully.",
    skills,
    experience: 0,
    education,
    certifications,
    projects,
    technologies,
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
    parsed = fallbackParseResume(resumeText);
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
