import { useState } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { CandidateLayout } from "@/components/layout/CandidateLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useListAssessments, useGetCandidateStats, useListCandidates
} from "@workspace/api-client-react";
import { ClipboardList, TrendingUp, Award, ArrowRight, CheckCircle, Clock, AlertCircle } from "lucide-react";

const DEMO_CANDIDATE_ID = 1;

const statusColors: Record<string, string> = {
  scheduled: "bg-yellow-50 border-yellow-200 text-yellow-700",
  in_progress: "bg-blue-50 border-blue-200 text-blue-700",
  completed: "bg-green-50 border-green-200 text-green-700",
  cancelled: "bg-red-50 border-red-200 text-red-700",
};

export default function CandidateDashboard() {
  const { data: assessments, isLoading: assLoading } = useListAssessments({ candidateId: DEMO_CANDIDATE_ID });
  const { data: stats, isLoading: statsLoading } = useGetCandidateStats(DEMO_CANDIDATE_ID);
  const { data: candidates } = useListCandidates();
  const candidatesArray = Array.isArray(candidates) ? candidates : [];
  const assessmentsArray = Array.isArray(assessments)
    ? assessments
    : assessments && typeof assessments === "object" && Array.isArray((assessments as any).data)
    ? (assessments as any).data
    : [];
  const candidate = candidatesArray.find((c) => c.id === DEMO_CANDIDATE_ID);
  const completedAssessment = assessmentsArray.find((a) => a.status === "completed");

  return (
    <CandidateLayout>
      <motion.div
        variants={{ animate: { transition: { staggerChildren: 0.08 } } }}
        initial="initial"
        animate="animate"
        className="space-y-8"
      >
        {/* Welcome Banner */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl bg-gradient-to-r from-primary to-primary/70 text-primary-foreground p-6"
        >
          <h1 className="text-2xl font-bold mb-1">
            Welcome back, {candidate?.name?.split(" ")[0] ?? "Candidate"}
          </h1>
          <p className="text-primary-foreground/80 text-sm">
            {candidate?.role ? `Applied for: ${candidate.role}` : "Complete your profile by uploading your resume."}
          </p>
          {!candidate?.resumeUrl && (
            <Link href="/candidate/resume">
              <Button variant="secondary" size="sm" className="mt-3 gap-1.5">
                Upload Resume <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          )}
        </motion.div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { icon: ClipboardList, label: "Total Assessments", value: statsLoading ? "—" : stats?.totalAssessments ?? 0, color: "text-blue-500", bg: "bg-blue-500/10" },
            { icon: CheckCircle, label: "Completed", value: statsLoading ? "—" : stats?.completedAssessments ?? 0, color: "text-green-500", bg: "bg-green-500/10" },
            { icon: TrendingUp, label: "Avg Score", value: statsLoading ? "—" : `${stats?.averageScore ?? 0}%`, color: "text-primary", bg: "bg-primary/10" },
            { icon: Award, label: "Best Score", value: statsLoading ? "—" : `${stats?.bestScore ?? 0}%`, color: "text-amber-500", bg: "bg-amber-500/10" },
          ].map((item, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
              <Card>
                <CardContent className="p-5">
                  <div className={`w-9 h-9 rounded-lg ${item.bg} flex items-center justify-center mb-3`}>
                    <item.icon className={`w-4 h-4 ${item.color}`} />
                  </div>
                  <div className="text-2xl font-bold">{item.value}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{item.label}</div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Skills & Quick Actions */}
        <div className="grid md:grid-cols-2 gap-6">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card className="h-full">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Your Skills</CardTitle>
              </CardHeader>
              <CardContent>
                {candidate?.skills?.length ? (
                  <div className="flex flex-wrap gap-2">
                    {candidate.skills.map((skill) => (
                      <Badge key={skill} variant="secondary" className="text-sm px-3 py-1">{skill}</Badge>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">Upload your resume to extract skills</p>
                    <Link href="/candidate/resume">
                      <Button variant="outline" size="sm" className="mt-3">Upload Resume</Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
            <Card className="h-full">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Link href="/candidate/resume">
                  <Button variant="outline" className="w-full justify-start gap-3 h-11">
                    <div className="w-7 h-7 rounded-md bg-blue-500/10 flex items-center justify-center">
                      <TrendingUp className="w-4 h-4 text-blue-500" />
                    </div>
                    Upload / Update Resume
                  </Button>
                </Link>
                <Link href="/candidate/interview-select">
                  <Button variant="outline" className="w-full justify-start gap-3 h-11">
                    <div className="w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center">
                      <ClipboardList className="w-4 h-4 text-primary" />
                    </div>
                    Start a New Assessment
                  </Button>
                </Link>
                {completedAssessment && (
                  <Link href={`/candidate/results/${completedAssessment.id}`}>
                    <Button variant="outline" className="w-full justify-start gap-3 h-11">
                      <div className="w-7 h-7 rounded-md bg-green-500/10 flex items-center justify-center">
                        <Award className="w-4 h-4 text-green-500" />
                      </div>
                      View Latest Results
                    </Button>
                  </Link>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* My Assessments */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold">My Assessments</CardTitle>
                <Link href="/candidate/interview-select">
                  <Button variant="ghost" size="sm" className="gap-1.5 text-primary">
                    New Assessment <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {assLoading ? (
                <div className="p-6 space-y-3">
                  {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
                </div>
              ) : assessmentsArray.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <ClipboardList className="w-10 h-10 mx-auto mb-3 opacity-20" />
                  <p className="text-sm mb-3">No assessments yet</p>
                  <Link href="/candidate/interview-select">
                    <Button size="sm">Take Your First Assessment</Button>
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {assessmentsArray.map((a) => (
                    <div key={a.id} className="flex items-center justify-between px-4 py-3 hover:bg-muted/30 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className={`w-2 h-2 rounded-full ${a.status === "completed" ? "bg-green-500" : a.status === "in_progress" ? "bg-blue-500 animate-pulse" : "bg-yellow-500"}`} />
                        <div>
                          <p className="font-medium text-sm capitalize">{a.roundType} Round</p>
                          <p className="text-xs text-muted-foreground">{a.jobTitle ?? `Job #${a.jobId}`} • {new Date(a.createdAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {a.score !== null && (
                          <div className="text-right">
                            <span className="font-semibold text-sm">{a.score}%</span>
                          </div>
                        )}
                        <span className={`text-xs px-2 py-0.5 rounded-full border capitalize ${statusColors[a.status] ?? ""}`}>
                          {a.status.replace("_", " ")}
                        </span>
                        {a.status === "scheduled" && (
                          <Link href={`/candidate/assessment/${a.id}`}>
                            <Button size="sm" className="h-7 text-xs">Start</Button>
                          </Link>
                        )}
                        {a.status === "completed" && (
                          <Link href={`/candidate/results/${a.id}`}>
                            <Button variant="outline" size="sm" className="h-7 text-xs">Results</Button>
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </CandidateLayout>
  );
}
