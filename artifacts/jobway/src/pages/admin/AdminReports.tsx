import { motion } from "framer-motion";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  useListAssessments, useGetDashboardStats, useGetSkillBreakdown
} from "@workspace/api-client-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Cell
} from "recharts";
import { TrendingUp, Award, Target } from "lucide-react";

const gradeColor: Record<string, string> = {
  "A+": "bg-green-100 text-green-700",
  "A": "bg-emerald-100 text-emerald-700",
  "B": "bg-blue-100 text-blue-700",
  "C": "bg-yellow-100 text-yellow-700",
  "D": "bg-red-100 text-red-700",
};

function getGrade(score: number) {
  if (score >= 90) return "A+";
  if (score >= 80) return "A";
  if (score >= 70) return "B";
  if (score >= 60) return "C";
  return "D";
}

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

export default function AdminReports() {
  const { data: assessments, isLoading: assLoading } = useListAssessments({ status: "completed" });
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: skills, isLoading: skillLoading } = useGetSkillBreakdown();

  const completed = (assessments ?? []).filter((a) => a.score !== null);

  const scoreDistribution = [
    { range: "0-40", count: completed.filter((a) => (a.score ?? 0) < 40).length },
    { range: "40-60", count: completed.filter((a) => (a.score ?? 0) >= 40 && (a.score ?? 0) < 60).length },
    { range: "60-75", count: completed.filter((a) => (a.score ?? 0) >= 60 && (a.score ?? 0) < 75).length },
    { range: "75-90", count: completed.filter((a) => (a.score ?? 0) >= 75 && (a.score ?? 0) < 90).length },
    { range: "90+", count: completed.filter((a) => (a.score ?? 0) >= 90).length },
  ];

  const roundScores = ["technical", "aptitude", "coding", "hr"].map((round) => {
    const group = completed.filter((a) => a.roundType === round);
    const avg = group.length > 0 ? Math.round(group.reduce((s, a) => s + (a.score ?? 0), 0) / group.length) : 0;
    return { round: round.charAt(0).toUpperCase() + round.slice(1), avg, count: group.length };
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Reports & Analytics</h1>
          <p className="text-muted-foreground text-sm mt-1">Hiring performance and candidate insights</p>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-4">
          {[
            {
              icon: TrendingUp,
              label: "Average Score",
              value: `${stats?.averageScore ?? 0}%`,
              color: "text-primary",
              bg: "bg-primary/10"
            },
            {
              icon: Award,
              label: "Shortlisted",
              value: stats?.shortlisted ?? 0,
              color: "text-violet-500",
              bg: "bg-violet-500/10"
            },
            {
              icon: Target,
              label: "Completion Rate",
              value: stats ? `${stats.totalAssessments > 0 ? Math.round((stats.completedAssessments / stats.totalAssessments) * 100) : 0}%` : "—",
              color: "text-emerald-500",
              bg: "bg-emerald-500/10"
            },
          ].map((item, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
              <Card>
                <CardContent className="p-5 flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-lg ${item.bg} flex items-center justify-center`}>
                    <item.icon className={`w-5 h-5 ${item.color}`} />
                  </div>
                  <div>
                    <div className="text-2xl font-bold">{item.value}</div>
                    <div className="text-xs text-muted-foreground">{item.label}</div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Charts */}
        <div className="grid lg:grid-cols-2 gap-6">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold">Score Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={scoreDistribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="range" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                    <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {scoreDistribution.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold">Average Score by Round</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={roundScores}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="round" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                    <Bar dataKey="avg" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Skill Coverage */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold">Skill Coverage in Candidate Pool</CardTitle>
            </CardHeader>
            <CardContent>
              {skillLoading ? (
                <Skeleton className="h-52 w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={skills?.slice(0, 10) ?? []} layout="vertical" margin={{ left: 24 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                    <YAxis dataKey="skill" type="category" tick={{ fontSize: 11 }} width={90} />
                    <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                    <Bar dataKey="count" fill="hsl(var(--chart-2))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Completed Assessments Table */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold">Completed Assessment Records</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {assLoading ? (
                <div className="p-6 space-y-3">
                  {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/50">
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Candidate</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Job</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Round</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Score</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Grade</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Completed</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {(assessments ?? []).map((a) => (
                        <tr key={a.id} className="hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3 font-medium">{a.candidateName ?? `#${a.candidateId}`}</td>
                          <td className="px-4 py-3 text-muted-foreground">{a.jobTitle ?? `Job #${a.jobId}`}</td>
                          <td className="px-4 py-3 capitalize">{a.roundType}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-24 h-1.5 bg-muted rounded-full overflow-hidden">
                                <div className="h-full bg-primary rounded-full" style={{ width: `${a.score ?? 0}%` }} />
                              </div>
                              <span className="font-medium">{a.score ?? 0}%</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${gradeColor[getGrade(a.score ?? 0)] ?? "bg-gray-100 text-gray-700"}`}>
                              {getGrade(a.score ?? 0)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground text-xs">
                            {a.completedAt ? new Date(a.completedAt).toLocaleDateString() : "—"}
                          </td>
                        </tr>
                      ))}
                      {(assessments ?? []).length === 0 && (
                        <tr>
                          <td colSpan={6} className="text-center py-10 text-muted-foreground">No completed assessments yet</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </AdminLayout>
  );
}
