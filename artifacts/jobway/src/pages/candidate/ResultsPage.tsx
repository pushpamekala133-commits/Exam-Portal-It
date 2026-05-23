import { useParams, Link } from "wouter";
import { motion } from "framer-motion";
import { CandidateLayout } from "@/components/layout/CandidateLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useGetAssessmentResult, useGetAssessment
} from "@workspace/api-client-react";
import {
  RadialBarChart, RadialBar, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell
} from "recharts";
import { CheckCircle, XCircle, TrendingUp, Lightbulb, RotateCcw, ArrowRight } from "lucide-react";

const gradeData: Record<string, { color: string; bg: string; text: string }> = {
  "A+": { color: "text-green-600", bg: "bg-green-50", text: "Outstanding" },
  "A": { color: "text-emerald-600", bg: "bg-emerald-50", text: "Excellent" },
  "B": { color: "text-blue-600", bg: "bg-blue-50", text: "Good" },
  "C": { color: "text-yellow-600", bg: "bg-yellow-50", text: "Average" },
  "D": { color: "text-red-600", bg: "bg-red-50", text: "Needs Improvement" },
};

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444"];

export default function ResultsPage() {
  const params = useParams<{ id: string }>();
  const assessmentId = Number(params.id);

  const { data: result, isLoading: resLoading } = useGetAssessmentResult(assessmentId, {
    query: { enabled: !!assessmentId }
  });
  const { data: assessment } = useGetAssessment(assessmentId, {
    query: { enabled: !!assessmentId }
  });

  if (resLoading) {
    return (
      <CandidateLayout>
        <div className="max-w-2xl mx-auto space-y-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-36 w-full" />)}
        </div>
      </CandidateLayout>
    );
  }

  if (!result) {
    return (
      <CandidateLayout>
        <div className="text-center py-20">
          <p className="text-muted-foreground">Result not found.</p>
          <Link href="/candidate/dashboard">
            <Button variant="outline" className="mt-4">Back to Dashboard</Button>
          </Link>
        </div>
      </CandidateLayout>
    );
  }

  const grade = result.grade;
  const gradeInfo = gradeData[grade] ?? gradeData["C"];
  const radialData = [{ name: "Score", value: result.score, fill: "hsl(var(--primary))" }];

  return (
    <CandidateLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Assessment Results</h1>
          <p className="text-muted-foreground text-sm mt-1 capitalize">
            {assessment?.roundType ?? "Assessment"} Round · {assessment?.jobTitle ?? ""}
          </p>
        </div>

        {/* Score Card */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="overflow-hidden">
            <CardContent className="p-0">
              <div className="bg-gradient-to-br from-primary to-primary/70 text-primary-foreground p-8">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-primary-foreground/70 text-sm mb-1">Your Score</p>
                    <div className="text-6xl font-black">{result.score}%</div>
                    <div className={`inline-flex items-center gap-2 mt-2 px-3 py-1 rounded-full text-sm font-semibold bg-white/20`}>
                      <span>{grade}</span>
                      <span>·</span>
                      <span>{gradeInfo.text}</span>
                    </div>
                  </div>
                  <div className="text-right space-y-2">
                    <div>
                      <p className="text-primary-foreground/70 text-xs">Correct</p>
                      <p className="text-2xl font-bold">{result.correctAnswers}/{result.totalQuestions}</p>
                    </div>
                    {result.completedAt && (
                      <div>
                        <p className="text-primary-foreground/70 text-xs">Completed</p>
                        <p className="text-sm font-medium">{new Date(result.completedAt).toLocaleDateString()}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-4">
                <Progress value={result.score} className="h-2" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Skill Analysis */}
        {result.skillAnalysis && result.skillAnalysis.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-primary" /> Skill Analysis
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {result.skillAnalysis.map((item, i) => (
                  <div key={i} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{item.skill}</span>
                      <span className="text-muted-foreground">{item.score}/{item.maxScore} pts</span>
                    </div>
                    <Progress
                      value={item.maxScore > 0 ? (item.score / item.maxScore) * 100 : 0}
                      className="h-2"
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Bar Chart */}
        {result.skillAnalysis && result.skillAnalysis.length > 1 && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold">Performance by Topic</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={result.skillAnalysis}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="skill" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                    <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                      {result.skillAnalysis.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Recommendations */}
        {result.recommendations && result.recommendations.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-amber-500" /> AI Recommendations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {result.recommendations.map((rec, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <CheckCircle className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                      {rec}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Actions */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="flex gap-3"
        >
          <Link href="/candidate/interview-select">
            <Button variant="outline" className="gap-2">
              <RotateCcw className="w-4 h-4" /> Take Another Round
            </Button>
          </Link>
          <Link href="/candidate/dashboard">
            <Button className="gap-2">
              Dashboard <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </motion.div>
      </div>
    </CandidateLayout>
  );
}
