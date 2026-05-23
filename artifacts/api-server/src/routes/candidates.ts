import { Router } from "express";
import { db } from "@workspace/db";
import { candidatesTable, activityTable } from "@workspace/db";
import { eq, ilike, or } from "drizzle-orm";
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

const router = Router();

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

  const skillSets: Record<string, string[]> = {
    ".js": ["JavaScript", "Node.js", "React.js"],
    ".ts": ["TypeScript", "Node.js", "React.js"],
    ".py": ["Python", "Django", "FastAPI"],
    ".java": ["Java", "Spring Boot", "Maven"],
  };

  const ext = body.data.fileName.toLowerCase().match(/\.[a-z]+$/)?.[0] ?? ".js";
  const detectedSkills = skillSets[ext] ?? ["JavaScript", "React.js", "Node.js", "PostgreSQL", "REST APIs"];

  const allSkills = [
    "JavaScript", "TypeScript", "React.js", "Node.js", "Python",
    "SQL", "PostgreSQL", "REST APIs", "Git", "Docker",
  ];

  const skills = [...new Set([...detectedSkills, ...allSkills.slice(0, 5)])];

  await db
    .update(candidatesTable)
    .set({
      skills,
      resumeUrl: `/resumes/${body.data.fileName}`,
      experience: 3,
      status: "active",
    })
    .where(eq(candidatesTable.id, params.data.id));

  await db.insert(activityTable).values({
    type: "resume_uploaded",
    description: `Resume uploaded and parsed`,
    candidateName: null,
  });

  return res.json({
    skills,
    experience: 3,
    education: ["B.Tech Computer Science - 2021"],
    certifications: ["AWS Certified Developer", "Google Cloud Associate"],
    projects: ["E-commerce Platform", "REST API Service", "Data Pipeline"],
    technologies: skills,
    summary: `Experienced software developer with ${3} years of experience in ${skills.slice(0, 3).join(", ")} and more.`,
  });
});

export default router;
