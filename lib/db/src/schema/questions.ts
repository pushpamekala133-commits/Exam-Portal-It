import { pgTable, serial, integer, text } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const questionsTable = pgTable("questions", {
  id: serial("id").primaryKey(),
  assessmentId: integer("assessment_id").notNull(),
  type: text("type").notNull(),
  difficulty: text("difficulty").notNull(),
  questionText: text("question_text").notNull(),
  options: text("options").array(),
  correctAnswer: text("correct_answer"),
  topic: text("topic"),
  points: integer("points").notNull().default(10),
});

export const insertQuestionSchema = createInsertSchema(questionsTable).omit({ id: true });
export type InsertQuestion = z.infer<typeof insertQuestionSchema>;
export type Question = typeof questionsTable.$inferSelect;
