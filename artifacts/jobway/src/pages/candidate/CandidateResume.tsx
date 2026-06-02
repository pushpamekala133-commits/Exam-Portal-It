import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import { CandidateLayout } from "@/components/layout/CandidateLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { useUploadResume, getListCandidatesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import {
  Upload, FileText, CheckCircle, Brain, Cpu, GraduationCap,
  Folder, Award, Users, Target, Zap, Star, ArrowRight, RotateCcw,
} from "lucide-react";

const DEMO_CANDIDATE_ID = 1;

type ParsedResume = {
  skills: string[];
  experience: number;
  education: string[];
  certifications: string[];
  projects: string[];
  technologies: string[];
  summary: string;
};

type CandidateProfile = {
  strengths: string[];
  skillCategories: { name: string; skills: string[] }[];
  experienceLevel: "Beginner" | "Intermediate" | "Advanced";
  projectDomains: string[];
  areasOfInterest: string[];
};

function buildProfile(parsed: ParsedResume): CandidateProfile {
  const allSkills = [...new Set([...parsed.skills, ...parsed.technologies])];

  // Categorize skills
  const categories: Record<string, string[]> = {
    "Programming Languages": [],
    "Frameworks & Libraries": [],
    "Databases": [],
    "Tools & Platforms": [],
    "Other Skills": [],
  };

  const langKeywords = ["python", "java", "javascript", "typescript", "c++", "c#", "ruby", "go", "rust", "php", "swift", "kotlin", "r", "matlab", "scala"];
  const frameworkKeywords = ["react", "angular", "vue", "django", "flask", "spring", "express", "node", "next", "fastapi", "laravel", ".net", "tensorflow", "pytorch", "keras"];
  const dbKeywords = ["sql", "mysql", "postgresql", "mongodb", "redis", "oracle", "sqlite", "cassandra", "dynamodb", "firebase"];
  const toolKeywords = ["git", "docker", "kubernetes", "aws", "azure", "gcp", "linux", "jenkins", "ci/cd", "jira", "figma", "postman", "vscode"];

  for (const skill of allSkills) {
    const lower = skill.toLowerCase();
    if (langKeywords.some((k) => lower.includes(k))) {
      categories["Programming Languages"].push(skill);
    } else if (frameworkKeywords.some((k) => lower.includes(k))) {
      categories["Frameworks & Libraries"].push(skill);
    } else if (dbKeywords.some((k) => lower.includes(k))) {
      categories["Databases"].push(skill);
    } else if (toolKeywords.some((k) => lower.includes(k))) {
      categories["Tools & Platforms"].push(skill);
    } else {
      categories["Other Skills"].push(skill);
    }
  }

  const skillCategories = Object.entries(categories)
    .filter(([, skills]) => skills.length > 0)
    .map(([name, skills]) => ({ name, skills }));

  // Experience level
  const experienceLevel: CandidateProfile["experienceLevel"] =
    parsed.experience >= 5 ? "Advanced" : parsed.experience >= 2 ? "Intermediate" : "Beginner";

  // Project domains from project names
  const projectDomains = parsed.projects
    .map((p) => p.split("-")[0]?.trim() ?? p)
    .slice(0, 5);

  // Areas of interest inferred from skills + projects
  const interestMap: Record<string, string[]> = {
    "Web Development": ["react", "angular", "vue", "html", "css", "javascript", "typescript", "node", "express", "django", "flask"],
    "Machine Learning / AI": ["machine learning", "deep learning", "tensorflow", "pytorch", "keras", "nlp", "computer vision", "ai"],
    "Data Science": ["pandas", "numpy", "matplotlib", "data analysis", "statistics", "r", "tableau", "power bi"],
    "Mobile Development": ["android", "ios", "react native", "flutter", "swift", "kotlin"],
    "Cloud & DevOps": ["aws", "azure", "gcp", "docker", "kubernetes", "ci/cd", "devops", "terraform"],
    "Database Engineering": ["sql", "mysql", "postgresql", "mongodb", "redis", "database"],
    "Cybersecurity": ["security", "ethical hacking", "penetration testing", "cryptography", "network security"],
    "Backend Development": ["java", "spring", "python", "node", "api", "microservices", "rest"],
  };

  const allText = [...allSkills, ...parsed.projects].join(" ").toLowerCase();
  const areasOfInterest = Object.entries(interestMap)
    .filter(([, keywords]) => keywords.some((k) => allText.includes(k)))
    .map(([area]) => area)
    .slice(0, 4);

  // Strengths
  const strengths: string[] = [];
  if (categories["Programming Languages"].length >= 2) strengths.push("Multi-language programmer");
  if (parsed.certifications.length > 0) strengths.push("Certified professional");
  if (parsed.projects.length >= 2) strengths.push("Hands-on project experience");
  if (parsed.experience > 0) strengths.push(`${parsed.experience}+ years of experience`);
  if (categories["Frameworks & Libraries"].length >= 2) strengths.push("Full-stack capable");
  if (areasOfInterest.includes("Machine Learning / AI")) strengths.push("AI/ML enthusiast");
  if (strengths.length === 0) strengths.push("Motivated learner", "Academic foundation");

  return { strengths, skillCategories, experienceLevel, projectDomains, areasOfInterest };
}

const levelColors = {
  Beginner: "bg-green-100 text-green-700 border-green-200",
  Intermediate: "bg-blue-100 text-blue-700 border-blue-200",
  Advanced: "bg-purple-100 text-purple-700 border-purple-200",
};

const steps = ["Upload", "Parse", "Profile", "Assess"];

export default function CandidateResume() {
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [dragOver, setDragOver] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [parsed, setParsed] = useState<ParsedResume | null>(null);
  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [parsing, setParsing] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const uploadMutation = useUploadResume();

  const handleFile = (f: File) => {
    if (!f.name.match(/\.(pdf|docx|doc)$/i)) {
      toast({ title: "Unsupported file type", description: "Please upload a PDF or DOCX file", variant: "destructive" });
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      toast({ title: "File too large", description: "Maximum file size is 10MB", variant: "destructive" });
      return;
    }
    setFile(f);
    setParsed(null);
    setProfile(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const simulateProgress = () => {
    setProgress(0);
    const interval = setInterval(() => {
      setProgress((p) => {
        if (p >= 90) { clearInterval(interval); return 90; }
        return p + Math.random() * 12;
      });
    }, 200);
    return interval;
  };

  const handleUpload = async () => {
    if (!file) return;
    setParsing(true);
    setStep(1);
    const interval = simulateProgress();

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = (reader.result as string).split(",")[1] ?? "";
      uploadMutation.mutate(
        { id: DEMO_CANDIDATE_ID, data: { fileName: file.name, fileContent: base64 } },
        {
          onSuccess: (data) => {
            clearInterval(interval);
            setProgress(100);
            setTimeout(() => {
              const p: ParsedResume = {
                skills: data.skills ?? [],
                experience: data.experience ?? 0,
                education: data.education ?? [],
                certifications: data.certifications ?? [],
                projects: data.projects ?? [],
                technologies: data.technologies ?? [],
                summary: data.summary ?? "",
              };
              setParsed(p);
              const prof = buildProfile(p);
              setProfile(prof);
              setParsing(false);
              setStep(2);
              queryClient.invalidateQueries({ queryKey: getListCandidatesQueryKey() });
              toast({ title: "Resume analyzed successfully" });
            }, 400);
          },
          onError: (error) => {
            clearInterval(interval);
            setParsing(false);
            setProgress(0);
            setStep(0);
            const description = error instanceof Error ? error.message : "Unable to upload resume. Please try again.";
            toast({ title: "Upload failed", description, variant: "destructive" });
          },
        }
      );
    };
    reader.readAsDataURL(file);
  };

  const progressSteps = ["Upload Resume", "AI Parsing", "Profile Review", "Start Assessment"];

  return (
    <CandidateLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Resume-Based Assessment</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Upload your resume to get a personalized AI-generated technical assessment.
          </p>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center gap-0">
          {steps.map((s, i) => (
            <div key={s} className="flex items-center flex-1">
              <div className="flex flex-col items-center gap-1">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors ${
                  i < step ? "bg-primary border-primary text-primary-foreground"
                  : i === step ? "border-primary text-primary bg-primary/10"
                  : "border-muted-foreground/30 text-muted-foreground/50"
                }`}>
                  {i < step ? <CheckCircle className="w-4 h-4" /> : i + 1}
                </div>
                <span className={`text-xs hidden sm:block ${i <= step ? "text-foreground font-medium" : "text-muted-foreground"}`}>{s}</span>
              </div>
              {i < steps.length - 1 && (
                <div className={`flex-1 h-0.5 mx-2 mb-4 transition-colors ${i < step ? "bg-primary" : "bg-muted-foreground/20"}`} />
              )}
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {/* Step 0: Upload */}
          {step === 0 && (
            <motion.div key="upload" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}>
              <Card>
                <CardContent className="p-6 space-y-4">
                  <div
                    className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors ${
                      dragOver ? "border-primary bg-primary/5"
                      : file ? "border-green-400 bg-green-50/50"
                      : "border-border hover:border-primary/50 hover:bg-muted/40"
                    }`}
                    onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleDrop}
                    onClick={() => fileRef.current?.click()}
                  >
                    {file ? (
                      <div className="flex flex-col items-center gap-3">
                        <FileText className="w-14 h-14 text-green-500" />
                        <p className="font-semibold text-green-700 text-lg">{file.name}</p>
                        <p className="text-sm text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
                        <p className="text-xs text-muted-foreground">Click to select a different file</p>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-4">
                        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                          <Upload className="w-8 h-8 text-primary" />
                        </div>
                        <div>
                          <p className="font-semibold text-lg">Drop your resume here or click to browse</p>
                          <p className="text-sm text-muted-foreground mt-1">PDF, DOC, or DOCX — max 10MB</p>
                        </div>
                        <div className="flex gap-2 text-xs text-muted-foreground">
                          <Badge variant="outline">PDF</Badge>
                          <Badge variant="outline">DOCX</Badge>
                          <Badge variant="outline">DOC</Badge>
                        </div>
                      </div>
                    )}
                    <input ref={fileRef} type="file" accept=".pdf,.doc,.docx" className="hidden"
                      onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
                  </div>

                  {file && (
                    <Button onClick={handleUpload} className="w-full gap-2 h-11" disabled={uploadMutation.isPending}>
                      <Brain className="w-4 h-4" />
                      Analyze Resume with AI
                    </Button>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Step 1: Parsing Progress */}
          {step === 1 && (
            <motion.div key="parsing" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}>
              <Card>
                <CardContent className="p-8 space-y-6">
                  <div className="text-center space-y-3">
                    <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
                      <Brain className="w-8 h-8 text-primary animate-pulse" />
                    </div>
                    <h2 className="text-lg font-semibold">AI is analyzing your resume...</h2>
                    <p className="text-sm text-muted-foreground">Extracting skills, education, certifications, and building your profile</p>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        {progress < 25 ? "Extracting text content..."
                          : progress < 50 ? "Identifying skills and technologies..."
                          : progress < 75 ? "Analyzing education and certifications..."
                          : "Building your candidate profile..."}
                      </span>
                      <span className="font-medium">{Math.round(progress)}%</span>
                    </div>
                    <Progress value={progress} className="h-3" />
                  </div>
                  <div className="grid grid-cols-4 gap-3">
                    {["Skills", "Education", "Certifications", "Projects"].map((item, i) => (
                      <div key={item} className={`text-center p-3 rounded-lg border text-xs font-medium transition-colors ${
                        progress > (i + 1) * 22 ? "bg-primary/10 border-primary/30 text-primary" : "bg-muted/40 text-muted-foreground"
                      }`}>
                        {item}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Step 2: Parsed Results + Profile */}
          {step === 2 && parsed && profile && (
            <motion.div key="profile" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="space-y-5">
              {/* Success Banner */}
              <div className="flex items-center gap-3 p-4 rounded-xl bg-green-50 border border-green-200">
                <CheckCircle className="w-5 h-5 text-green-600 shrink-0" />
                <div>
                  <p className="font-semibold text-green-800">Resume analyzed successfully</p>
                  <p className="text-sm text-green-600">AI extracted your profile. Review below and continue to your assessment.</p>
                </div>
              </div>

              {/* Professional Summary */}
              {parsed.summary && (
                <Card>
                  <CardContent className="p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <Star className="w-4 h-4 text-amber-500" />
                      <h3 className="font-semibold text-sm">Professional Summary</h3>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{parsed.summary}</p>
                  </CardContent>
                </Card>
              )}

              {/* AI Profile Card */}
              <Card className="border-primary/20 bg-primary/5">
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Zap className="w-4 h-4 text-primary" />
                      <h3 className="font-semibold text-sm">AI-Generated Candidate Profile</h3>
                    </div>
                    <Badge className={`text-xs border ${levelColors[profile.experienceLevel]}`}>
                      {profile.experienceLevel}
                    </Badge>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Strengths</p>
                      <div className="flex flex-wrap gap-1.5">
                        {profile.strengths.map((s) => (
                          <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>
                        ))}
                      </div>
                    </div>
                    {profile.areasOfInterest.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Areas of Interest</p>
                        <div className="flex flex-wrap gap-1.5">
                          {profile.areasOfInterest.map((a) => (
                            <Badge key={a} variant="outline" className="text-xs">{a}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Skills by Category */}
              {profile.skillCategories.length > 0 && (
                <Card>
                  <CardContent className="p-5 space-y-4">
                    <div className="flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-primary" />
                      <h3 className="font-semibold text-sm">Extracted Skills</h3>
                    </div>
                    {profile.skillCategories.map((cat) => (
                      <div key={cat.name}>
                        <p className="text-xs font-medium text-muted-foreground mb-1.5">{cat.name}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {cat.skills.map((s) => (
                            <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>
                          ))}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              <div className="grid md:grid-cols-2 gap-4">
                {/* Education */}
                <Card>
                  <CardContent className="p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <GraduationCap className="w-4 h-4 text-primary" />
                      <h3 className="font-semibold text-sm">Education</h3>
                    </div>
                    <ul className="space-y-2">
                      {parsed.education.map((e, i) => (
                        <li key={i} className="text-sm text-muted-foreground leading-relaxed">{e}</li>
                      ))}
                    </ul>
                    <Separator className="my-3" />
                    <span className="text-sm font-medium">{parsed.experience} years</span>
                    <span className="text-xs text-muted-foreground ml-1">experience</span>
                  </CardContent>
                </Card>

                {/* Certifications */}
                {parsed.certifications.length > 0 && (
                  <Card>
                    <CardContent className="p-5">
                      <div className="flex items-center gap-2 mb-3">
                        <Award className="w-4 h-4 text-primary" />
                        <h3 className="font-semibold text-sm">Certifications</h3>
                      </div>
                      <ul className="space-y-2">
                        {parsed.certifications.map((c, i) => (
                          <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                            <CheckCircle className="w-3 h-3 text-green-500 shrink-0 mt-0.5" /> {c}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}

                {/* Projects */}
                {parsed.projects.length > 0 && (
                  <Card>
                    <CardContent className="p-5">
                      <div className="flex items-center gap-2 mb-3">
                        <Folder className="w-4 h-4 text-primary" />
                        <h3 className="font-semibold text-sm">Projects</h3>
                      </div>
                      <ul className="space-y-2">
                        {parsed.projects.map((p, i) => (
                          <li key={i} className="text-sm text-muted-foreground">{p}</li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}

                {/* Areas of Interest */}
                {profile.areasOfInterest.length > 0 && (
                  <Card>
                    <CardContent className="p-5">
                      <div className="flex items-center gap-2 mb-3">
                        <Target className="w-4 h-4 text-primary" />
                        <h3 className="font-semibold text-sm">Areas of Interest</h3>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {profile.areasOfInterest.map((a) => (
                          <Badge key={a} variant="outline" className="text-xs">{a}</Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Assessment Preview */}
              <Card className="bg-blue-50/50 border-blue-200">
                <CardContent className="p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Brain className="w-4 h-4 text-blue-600" />
                    <h3 className="font-semibold text-sm text-blue-800">Your Personalized Assessment Will Include</h3>
                  </div>
                  <div className="grid sm:grid-cols-3 gap-3">
                    {[
                      { label: "MCQ Questions", desc: "Based on your specific skills" },
                      { label: "Scenario Questions", desc: "Real-world problems from your stack" },
                      { label: "Short Answer", desc: "Conceptual depth questions" },
                    ].map((item) => (
                      <div key={item.label} className="bg-white rounded-lg p-3 border border-blue-100">
                        <p className="text-xs font-semibold text-blue-700">{item.label}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-blue-600 mt-3">
                    Questions will be generated from: <strong>{parsed.skills.slice(0, 5).join(", ")}{parsed.skills.length > 5 ? ` +${parsed.skills.length - 5} more` : ""}</strong>
                  </p>
                </CardContent>
              </Card>

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => { setParsed(null); setProfile(null); setFile(null); setStep(0); }} className="gap-2">
                  <RotateCcw className="w-4 h-4" /> Upload Different Resume
                </Button>
                <Button onClick={() => navigate("/candidate/interview-select")} className="gap-2 flex-1 sm:flex-none">
                  Continue to Assessment <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </CandidateLayout>
  );
}
