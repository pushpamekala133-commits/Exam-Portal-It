import { db } from "@workspace/db";
import { jobsTable, candidatesTable } from "@workspace/db";

const seedJobs = [
  {
    title: "Frontend Developer",
    description: "Build modern web interfaces using React, TypeScript, and Tailwind CSS. Work with REST APIs and state management.",
    requirements: ["React", "TypeScript", "JavaScript", "HTML", "CSS", "REST APIs", "Git"],
    department: "Engineering",
    level: "Mid",
  },
  {
    title: "Backend Developer",
    description: "Design and build scalable REST APIs using Node.js or Python. Work with databases and cloud infrastructure.",
    requirements: ["Node.js", "Python", "SQL", "PostgreSQL", "REST APIs", "Docker", "Git"],
    department: "Engineering",
    level: "Mid",
  },
  {
    title: "Full Stack Developer",
    description: "Develop end-to-end web applications. Strong skills in both frontend React and backend Node.js/Python required.",
    requirements: ["React", "Node.js", "TypeScript", "SQL", "REST APIs", "Git", "Docker"],
    department: "Engineering",
    level: "Mid-Senior",
  },
  {
    title: "Data Scientist",
    description: "Analyze datasets, build ML models, and deliver insights. Python, pandas, and machine learning frameworks required.",
    requirements: ["Python", "Machine Learning", "pandas", "NumPy", "SQL", "TensorFlow", "Statistics"],
    department: "Data",
    level: "Mid",
  },
  {
    title: "DevOps Engineer",
    description: "Manage CI/CD pipelines, cloud infrastructure, and container orchestration with Docker and Kubernetes.",
    requirements: ["Docker", "Kubernetes", "AWS", "CI/CD", "Linux", "Python", "Terraform"],
    department: "Infrastructure",
    level: "Senior",
  },
  {
    title: "Mobile Developer",
    description: "Build cross-platform mobile applications using React Native or Flutter for iOS and Android.",
    requirements: ["React Native", "Flutter", "JavaScript", "TypeScript", "Android", "iOS", "REST APIs"],
    department: "Engineering",
    level: "Mid",
  },
  {
    title: "Java Developer",
    description: "Build enterprise applications using Java, Spring Boot, and microservices architecture.",
    requirements: ["Java", "Spring Boot", "Microservices", "SQL", "REST APIs", "Maven", "Git"],
    department: "Engineering",
    level: "Mid",
  },
  {
    title: "Machine Learning Engineer",
    description: "Design, build, and deploy ML models at scale using Python, TensorFlow, and PyTorch.",
    requirements: ["Python", "TensorFlow", "PyTorch", "Machine Learning", "Deep Learning", "SQL", "Docker"],
    department: "AI/ML",
    level: "Senior",
  },
];

const demoCandidateEmail = "alex@candidate.demo";

export async function seedDatabase() {
  // Seed jobs if none exist
  const existingJobs = await db.select().from(jobsTable);
  if (existingJobs.length === 0) {
    await db.insert(jobsTable).values(seedJobs);
    console.log(`[seed] Inserted ${seedJobs.length} job roles`);
  }

  // Ensure demo candidate exists
  const existing = await db.select().from(candidatesTable);
  if (existing.length === 0) {
    await db.insert(candidatesTable).values({
      name: "Alex Candidate",
      email: demoCandidateEmail,
      skills: [],
      status: "pending",
    });
    console.log("[seed] Created demo candidate");
  }
}
