import { useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { CandidateLayout } from "@/components/layout/CandidateLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  useListJobs, useCreateAssessment, useGenerateQuestions, useGetCandidate, getListAssessmentsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Code2, Brain, Cpu, Users, ArrowRight, Clock, BookOpen, CheckCircle, AlertTriangle, Zap } from "lucide-react";

const DEMO_CANDIDATE_ID = 1;

const rounds = [
  {
    id: "technical",
    label: "Technical Round",
    icon: Cpu,
    color: "text-blue-500",
    bg: "bg-blue-500/10",
    border: "border-blue-200",
    desc: "MCQs, scenario-based, and subjective questions personalized to your resume skills.",
    duration: 60,
    questions: "10-15",
    difficulty: "Medium-Hard",
  },
  {
    id: "aptitude",
    label: "Aptitude Round",
    icon: Brain,
    color: "text-purple-500",
    bg: "bg-purple-500/10",
    border: "border-purple-200",
    desc: "Logical reasoning, quantitative aptitude, verbal ability, and problem-solving.",
    duration: 45,
    questions: "8-12",
    difficulty: "Easy-Medium",
  },
  {
    id: "coding",
    label: "Coding Round",
    icon: Code2,
    color: "text-emerald-500",
    bg: "bg-emerald-500/10",
    border: "border-emerald-200",
    desc: "Real coding problems in your programming languages covering DSA and implementation.",
    duration: 90,
    questions: "3-5",
    difficulty: "Medium-Hard",
  },
  {
    id: "hr",
    label: "HR Round",
    icon: Users,
    color: "text-amber-500",
    bg: "bg-amber-500/10",
    border: "border-amber-200",
    desc: "Behavioral and situational questions to assess communication and culture fit.",
    duration: 30,
    questions: "6-10",
    difficulty: "Easy",
  },
];

export default function InterviewSelect() {
  const [selected, setSelected] = useState<string | null>(null);
  const [jobId, setJobId] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: jobs } = useListJobs();
  const { data: candidate } = useGetCandidate(DEMO_CANDIDATE_ID);
  const createAssessment = useCreateAssessment();
  const generateQuestions = useGenerateQuestions();

  const candidateSkills = (candidate?.skills as string[] | undefined) ?? [];
  const hasResume = !!(candidate?.resumeUrl) || candidateSkills.length > 0;

  const handleStart = async () => {
    if (!selected || !jobId) {
      toast({ title: "Please select a job role and round type", variant: "destructive" });
      return;
    }
    if (!hasResume) {
      toast({ title: "Please upload your resume first", description: "Go to the Resume page to upload and analyze your resume.", variant: "destructive" });
      return;
    }

    setLoading(true);
    const roundDuration = rounds.find((r) => r.id === selected)?.duration ?? 60;

    createAssessment.mutate(
      {
        data: {
          candidateId: DEMO_CANDIDATE_ID,
          jobId: Number(jobId),
          roundType: selected as "technical" | "aptitude" | "coding" | "hr",
          duration: roundDuration,
        },
      },
      {
        onSuccess: (assessment) => {
          generateQuestions.mutate(
            {
              data: {
                assessmentId: assessment.id,
                skills: candidateSkills,
                roundType: selected as "technical" | "aptitude" | "coding" | "hr",
                count: 10,
                difficulty: "mixed",
              },
            },
            {
              onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: getListAssessmentsQueryKey() });
                setLoading(false);
                navigate(`/candidate/assessment/${assessment.id}`);
              },
              onError: () => {
                setLoading(false);
                toast({ title: "Failed to generate questions", variant: "destructive" });
              },
            }
          );
        },
        onError: () => {
          setLoading(false);
          toast({ title: "Failed to create assessment", variant: "destructive" });
        },
      }
    );
  };

  return (
    <CandidateLayout>
      <div className="max-w-3xl mx-auto space-y-7">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Select Assessment Type</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Choose the round type and job role. Questions will be personalized to your resume.
          </p>
        </div>

        {/* Resume Status */}
        {hasResume ? (
          <div className="flex items-start gap-3 p-4 rounded-xl bg-green-50 border border-green-200">
            <Zap className="w-4 h-4 text-green-600 mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-green-800">Resume profile loaded</p>
              <p className="text-xs text-green-600 mt-0.5">
                Questions will be generated from your skills: <strong>{candidateSkills.slice(0, 5).join(", ")}{candidateSkills.length > 5 ? ` +${candidateSkills.length - 5} more` : ""}</strong>
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-amber-800">Resume not uploaded</p>
              <p className="text-xs text-amber-600 mt-0.5">Upload your resume first to get personalized questions.</p>
            </div>
            <Button size="sm" variant="outline" className="border-amber-300 text-amber-700 hover:bg-amber-100" onClick={() => navigate("/candidate/resume")}>
              Upload Resume
            </Button>
          </div>
        )}

        {/* Job Selection */}
        <div className="space-y-2">
          <Label className="text-sm font-semibold">Job Role</Label>
          <Select value={jobId} onValueChange={setJobId}>
            <SelectTrigger className="w-full max-w-xs">
              <SelectValue placeholder="Select a job role..." />
            </SelectTrigger>
            <SelectContent>
              {(jobs ?? []).map((j) => (
                <SelectItem key={j.id} value={String(j.id)}>{j.title}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Round Selection */}
        <div className="space-y-3">
          <Label className="text-sm font-semibold">Interview Round</Label>
          <div className="grid md:grid-cols-2 gap-4">
            {rounds.map((round, i) => (
              <motion.div key={round.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
                <Card
                  className={`cursor-pointer transition-all duration-200 ${
                    selected === round.id
                      ? `border-2 ${round.border} shadow-sm`
                      : "border hover:border-primary/30 hover:shadow-sm"
                  }`}
                  onClick={() => setSelected(round.id)}
                >
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div className={`w-10 h-10 rounded-lg ${round.bg} flex items-center justify-center`}>
                        <round.icon className={`w-5 h-5 ${round.color}`} />
                      </div>
                      {selected === round.id && <CheckCircle className="w-5 h-5 text-primary" />}
                    </div>
                    <h3 className="font-semibold mb-1">{round.label}</h3>
                    <p className="text-xs text-muted-foreground mb-3 leading-relaxed">{round.desc}</p>
                    <div className="flex flex-wrap gap-2">
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="w-3 h-3" /> {round.duration} min
                      </div>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <BookOpen className="w-3 h-3" /> {round.questions} questions
                      </div>
                      <Badge variant="secondary" className="text-xs px-1.5">{round.difficulty}</Badge>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Pre-assessment checklist */}
        {selected && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Card className="bg-muted/40">
              <CardContent className="p-5">
                <h3 className="font-semibold text-sm mb-3">Before you begin</h3>
                <ul className="space-y-2">
                  {[
                    "Ensure you have a stable internet connection",
                    "The exam will go fullscreen — avoid switching tabs",
                    "Answers are auto-saved every 30 seconds",
                    "You cannot pause the exam once started",
                    "Questions are personalized to your resume skills",
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                      <CheckCircle className="w-3.5 h-3.5 text-primary shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </motion.div>
        )}

        <Button
          onClick={handleStart}
          disabled={!selected || !jobId || loading || !hasResume}
          className="gap-2 px-8 h-11"
          size="lg"
        >
          {loading ? "Generating Personalized Questions..." : "Start Assessment"}
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
    </CandidateLayout>
  );
}
