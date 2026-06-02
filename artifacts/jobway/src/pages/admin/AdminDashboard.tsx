import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import {
  useGetDashboardStats,
  useGetRecentActivity,
  useGetSkillBreakdown,
} from "@workspace/api-client-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend
} from "recharts";
import { Users, Briefcase, ClipboardList, TrendingUp, Star, Activity } from "lucide-react";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

const fadeUp = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
};

export default function AdminDashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: activity, isLoading: activityLoading } = useGetRecentActivity();
  const { data: skillBreakdown, isLoading: skillLoading } = useGetSkillBreakdown();

  const activityItems = Array.isArray(activity) ? activity : [];

  const statCards = [
    { label: "Total Candidates", value: stats?.totalCandidates ?? 0, icon: Users, color: "text-blue-500", bg: "bg-blue-500/10" },
    { label: "Active Jobs", value: stats?.totalJobs ?? 0, icon: Briefcase, color: "text-emerald-500", bg: "bg-emerald-500/10" },
    { label: "Assessments", value: stats?.totalAssessments ?? 0, icon: ClipboardList, color: "text-amber-500", bg: "bg-amber-500/10" },
    { label: "Avg. Score", value: stats ? `${stats.averageScore}%` : "—", icon: TrendingUp, color: "text-primary", bg: "bg-primary/10" },
    { label: "Shortlisted", value: stats?.shortlisted ?? 0, icon: Star, color: "text-violet-500", bg: "bg-violet-500/10" },
    { label: "Completed", value: stats?.completedAssessments ?? 0, icon: Activity, color: "text-rose-500", bg: "bg-rose-500/10" },
  ];

  const typeLabel: Record<string, string> = {
    technical: "Technical",
    aptitude: "Aptitude",
    coding: "Coding",
    hr: "HR",
  };

  return (
    <AdminLayout>
      <motion.div
        variants={{ animate: { transition: { staggerChildren: 0.07 } } }}
        initial="initial"
        animate="animate"
        className="space-y-8"
      >
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">Platform overview and key metrics</p>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {statCards.map((stat, i) => (
            <motion.div key={i} variants={fadeUp}>
              <Card className="border-border/60">
                <CardContent className="p-5">
                  <div className={`w-9 h-9 rounded-lg ${stat.bg} flex items-center justify-center mb-3`}>
                    <stat.icon className={`w-4.5 h-4.5 ${stat.color}`} />
                  </div>
                  {statsLoading ? (
                    <Skeleton className="h-7 w-16 mb-1" />
                  ) : (
                    <div className="text-2xl font-bold tracking-tight mb-0.5">{stat.value}</div>
                  )}
                  <div className="text-xs text-muted-foreground">{stat.label}</div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Trend Line Chart */}
          <motion.div variants={fadeUp} className="lg:col-span-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold">Assessment Activity (Last 7 Days)</CardTitle>
              </CardHeader>
              <CardContent>
                {statsLoading ? (
                  <Skeleton className="h-52 w-full" />
                ) : (
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={stats?.recentTrend ?? []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                      <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                      />
                      <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Pie Chart */}
          <motion.div variants={fadeUp}>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold">Rounds Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                {statsLoading ? (
                  <Skeleton className="h-52 w-full" />
                ) : (
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={(stats?.assessmentsByRound ?? []).map((d) => ({ ...d, name: typeLabel[d.round] ?? d.round }))}
                        dataKey="count"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={3}
                      >
                        {(stats?.assessmentsByRound ?? []).map((_, index) => (
                          <Cell key={index} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                      />
                      <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Skill Breakdown + Activity */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Skill Bar Chart */}
          <motion.div variants={fadeUp}>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold">Top Skills Across Candidates</CardTitle>
              </CardHeader>
              <CardContent>
                {skillLoading ? (
                  <Skeleton className="h-52 w-full" />
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={skillBreakdown?.slice(0, 8) ?? []} layout="vertical" margin={{ left: 16 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                      <YAxis dataKey="skill" type="category" tick={{ fontSize: 11 }} width={80} />
                      <Tooltip
                        contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                      />
                      <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Recent Activity */}
          <motion.div variants={fadeUp}>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold">Recent Activity</CardTitle>
              </CardHeader>
              <CardContent>
                {activityLoading ? (
                  <div className="space-y-3">
                    {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
                    {activityItems.slice(0, 12).map((item) => (
                      <div key={item.id} className="flex items-start gap-3">
                        <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm leading-snug truncate">{item.description}</p>
                          {item.candidateName && (
                            <p className="text-xs text-primary/70 font-medium">{item.candidateName}</p>
                          )}
                          <p className="text-xs text-muted-foreground">{new Date(item.timestamp).toLocaleDateString()}</p>
                        </div>
                      </div>
                    ))}
                    {activityItems.length === 0 && (
                      <p className="text-sm text-muted-foreground text-center py-6">No activity yet</p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
