import { Router } from "express";
import { db } from "@workspace/db";
import { jobsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateJobBody,
  GetJobParams,
  UpdateJobParams,
  UpdateJobBody,
  DeleteJobParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/jobs", async (req, res) => {
  const jobs = await db.select().from(jobsTable).orderBy(jobsTable.createdAt);
  return res.json(
    jobs.map((j) => ({
      ...j,
      requirements: j.requirements ?? [],
      createdAt: j.createdAt.toISOString(),
    }))
  );
});

router.post("/jobs", async (req, res) => {
  const body = CreateJobBody.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "Invalid body" });

  const [job] = await db
    .insert(jobsTable)
    .values({ ...body.data, requirements: body.data.requirements ?? [] })
    .returning();

  return res.status(201).json({ ...job, requirements: job.requirements ?? [], createdAt: job.createdAt.toISOString() });
});

router.get("/jobs/:id", async (req, res) => {
  const params = GetJobParams.safeParse(req.params);
  if (!params.success) return res.status(400).json({ error: "Invalid id" });

  const [job] = await db.select().from(jobsTable).where(eq(jobsTable.id, params.data.id));
  if (!job) return res.status(404).json({ error: "Not found" });

  return res.json({ ...job, requirements: job.requirements ?? [], createdAt: job.createdAt.toISOString() });
});

router.patch("/jobs/:id", async (req, res) => {
  const params = UpdateJobParams.safeParse(req.params);
  const body = UpdateJobBody.safeParse(req.body);
  if (!params.success || !body.success) return res.status(400).json({ error: "Invalid input" });

  const [updated] = await db
    .update(jobsTable)
    .set(body.data)
    .where(eq(jobsTable.id, params.data.id))
    .returning();

  if (!updated) return res.status(404).json({ error: "Not found" });

  return res.json({ ...updated, requirements: updated.requirements ?? [], createdAt: updated.createdAt.toISOString() });
});

router.delete("/jobs/:id", async (req, res) => {
  const params = DeleteJobParams.safeParse(req.params);
  if (!params.success) return res.status(400).json({ error: "Invalid id" });

  await db.delete(jobsTable).where(eq(jobsTable.id, params.data.id));

  return res.status(204).send();
});

export default router;
