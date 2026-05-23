import { Router } from "express";
import { db } from "@workspace/db";
import { questionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { GenerateQuestionsBody, ListQuestionsQueryParams } from "@workspace/api-zod";

const router = Router();

const questionBank: Record<string, Array<{ type: string; questionText: string; options?: string[]; correctAnswer?: string; difficulty: string }>> = {
  technical: [
    { type: "mcq", questionText: "What is the time complexity of binary search?", options: ["O(n)", "O(log n)", "O(n log n)", "O(1)"], correctAnswer: "O(log n)", difficulty: "easy" },
    { type: "mcq", questionText: "Which HTTP method is idempotent?", options: ["POST", "PUT", "PATCH", "DELETE"], correctAnswer: "PUT", difficulty: "easy" },
    { type: "mcq", questionText: "What does REST stand for?", options: ["Remote Execution State Transfer", "Representational State Transfer", "Request State Transfer", "Resource State Transfer"], correctAnswer: "Representational State Transfer", difficulty: "easy" },
    { type: "mcq", questionText: "In React, what hook is used to manage side effects?", options: ["useState", "useEffect", "useContext", "useReducer"], correctAnswer: "useEffect", difficulty: "medium" },
    { type: "mcq", questionText: "What is a closure in JavaScript?", options: ["A function with no parameters", "A function that returns another function", "A function accessing outer scope variables", "A async function"], correctAnswer: "A function accessing outer scope variables", difficulty: "medium" },
    { type: "subjective", questionText: "Explain the difference between SQL and NoSQL databases. When would you choose each?", difficulty: "medium" },
    { type: "scenario", questionText: "You are tasked with designing a URL shortening service (like bit.ly). How would you approach this system design?", difficulty: "hard" },
    { type: "mcq", questionText: "What is the purpose of a database index?", options: ["To sort data", "To speed up queries", "To enforce uniqueness", "To compress data"], correctAnswer: "To speed up queries", difficulty: "medium" },
    { type: "mcq", questionText: "Which sorting algorithm has the best average-case time complexity?", options: ["Bubble Sort", "Insertion Sort", "Merge Sort", "Quick Sort"], correctAnswer: "Merge Sort", difficulty: "hard" },
    { type: "subjective", questionText: "Describe the SOLID principles in software engineering with examples.", difficulty: "hard" },
  ],
  aptitude: [
    { type: "mcq", questionText: "If a train travels 240 km in 4 hours, what is its speed?", options: ["50 km/h", "60 km/h", "70 km/h", "80 km/h"], correctAnswer: "60 km/h", difficulty: "easy" },
    { type: "mcq", questionText: "What comes next in the series: 2, 4, 8, 16, ?", options: ["24", "28", "32", "36"], correctAnswer: "32", difficulty: "easy" },
    { type: "mcq", questionText: "If 5 people can complete a task in 8 days, how many people are needed to complete it in 4 days?", options: ["8", "10", "12", "15"], correctAnswer: "10", difficulty: "medium" },
    { type: "mcq", questionText: "A is 30% more than B. B is what percent less than A?", options: ["23.08%", "25%", "26.92%", "30%"], correctAnswer: "23.08%", difficulty: "medium" },
    { type: "mcq", questionText: "In a class of 40 students, 25% passed. How many failed?", options: ["10", "25", "30", "35"], correctAnswer: "30", difficulty: "easy" },
    { type: "mcq", questionText: "Which word is the odd one out: Apple, Banana, Carrot, Grape?", options: ["Apple", "Banana", "Carrot", "Grape"], correctAnswer: "Carrot", difficulty: "easy" },
    { type: "mcq", questionText: "If COLD is coded as DPME, what is the code for HOT?", options: ["IPU", "IQU", "GPU", "GQU"], correctAnswer: "IPU", difficulty: "medium" },
    { type: "mcq", questionText: "A shopkeeper buys an item for Rs.800 and sells it for Rs.1000. What is the profit %?", options: ["20%", "25%", "30%", "15%"], correctAnswer: "25%", difficulty: "easy" },
  ],
  coding: [
    { type: "coding", questionText: "Write a function to reverse a string without using built-in reverse methods. Example: Input 'hello' → Output 'olleh'", difficulty: "easy" },
    { type: "coding", questionText: "Implement a function to check if a given string is a palindrome. Return true/false.", difficulty: "easy" },
    { type: "coding", questionText: "Write a function to find the two numbers in an array that sum to a target value. Return their indices.", difficulty: "medium" },
    { type: "coding", questionText: "Implement a binary search function that returns the index of a target in a sorted array, or -1 if not found.", difficulty: "medium" },
    { type: "coding", questionText: "Write a function to find the longest common substring between two strings.", difficulty: "hard" },
    { type: "coding", questionText: "Implement a function to detect if a linked list has a cycle using Floyd's tortoise and hare algorithm.", difficulty: "hard" },
  ],
  hr: [
    { type: "subjective", questionText: "Tell me about yourself and why you're interested in this role.", difficulty: "easy" },
    { type: "subjective", questionText: "Describe a situation where you had to work with a difficult team member. How did you handle it?", difficulty: "medium" },
    { type: "subjective", questionText: "Where do you see yourself in 5 years?", difficulty: "easy" },
    { type: "subjective", questionText: "What is your greatest professional achievement?", difficulty: "medium" },
    { type: "subjective", questionText: "Describe a time when you failed and what you learned from it.", difficulty: "hard" },
    { type: "subjective", questionText: "How do you handle pressure and tight deadlines?", difficulty: "medium" },
    { type: "mcq", questionText: "In a team conflict, what is the most productive first step?", options: ["Escalate to manager", "Ignore the conflict", "Have a direct conversation", "Document the issue"], correctAnswer: "Have a direct conversation", difficulty: "easy" },
  ],
};

const topicMap: Record<string, string[]> = {
  "JavaScript": ["technical"],
  "React.js": ["technical"],
  "Node.js": ["technical"],
  "Python": ["technical"],
  "SQL": ["technical"],
};

router.post("/questions/generate", async (req, res) => {
  const body = GenerateQuestionsBody.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "Invalid body" });

  const { assessmentId, skills, roundType, count, difficulty } = body.data;

  const bank = questionBank[roundType] ?? questionBank.technical;
  let pool = [...bank];

  if (difficulty && difficulty !== "mixed") {
    pool = pool.filter((q) => q.difficulty === difficulty);
  }

  const selected = pool.sort(() => Math.random() - 0.5).slice(0, Math.min(count, pool.length));

  const topics = skills.length > 0 ? skills : ["General"];

  const inserted = await db
    .insert(questionsTable)
    .values(
      selected.map((q, i) => ({
        assessmentId,
        type: q.type,
        difficulty: q.difficulty,
        questionText: q.questionText,
        options: q.options ?? [],
        correctAnswer: q.correctAnswer ?? null,
        topic: topics[i % topics.length],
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
