import { motion } from "framer-motion";
import { Link } from "wouter";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useListAssessments, useListCandidates } from "@workspace/api-client-react";
import { Eye, Clock, CheckCircle, XCircle, Play } from "lucide-react";

const statusColors: Record<string, string> = {
  scheduled: "bg-yellow-50 border-yellow-200 text-yellow-700",
  in_progress: "bg-blue-50 border-blue-200 text-blue-700",
  completed: "bg-green-50 border-green-200 text-green-700",
  cancelled: "bg-red-50 border-red-200 text-red-700",
};

const StatusIcon = ({ status }: { status: string }) => {
  if (status === "completed") return <CheckCircle className="w-4 h-4 text-green-500" />;
  if (status === "cancelled") return <XCircle className="w-4 h-4 text-red-500" />;
  if (status === "in_progress") return <Play className="w-4 h-4 text-blue-500" />;
  return <Clock className="w-4 h-4 text-yellow-500" />;
};

export default function AdminMonitoring() {
  const { data: assessments, isLoading } = useListAssessments();
  const { data: candidates } = useListCandidates();

  const live = (assessments ?? []).filter((a) => a.status === "in_progress");
  const upcoming = (assessments ?? []).filter((a) => a.status === "scheduled");
  const recent = (assessments ?? []).filter((a) => a.status === "completed").slice(0, 5);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Live Monitoring</h1>
          <p className="text-muted-foreground text-sm mt-1">Real-time assessment oversight and exam control</p>
        </div>

        {/* Status Overview */}
        <div className="grid grid-cols-4 gap-4">
          {[
            { label: "Live Now", value: live.length, color: "text-blue-500", bg: "bg-blue-500/10", dot: "bg-blue-500 animate-pulse" },
            { label: "Scheduled", value: upcoming.length, color: "text-yellow-500", bg: "bg-yellow-500/10", dot: "bg-yellow-500" },
            { label: "Completed Today", value: recent.length, color: "text-green-500", bg: "bg-green-500/10", dot: "bg-green-500" },
            { label: "Total Candidates", value: candidates?.length ?? 0, color: "text-primary", bg: "bg-primary/10", dot: "bg-primary" },
          ].map((item, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className={`w-2.5 h-2.5 rounded-full ${item.dot} mt-0.5`} />
                  <div>
                    <div className="text-2xl font-bold">{item.value}</div>
                    <div className="text-xs text-muted-foreground">{item.label}</div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Live Exams */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
              <CardTitle className="text-base font-semibold">Active Exams</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : live.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                <Play className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No assessments currently in progress</p>
              </div>
            ) : (
              <div className="space-y-3">
                {live.map((a) => (
                  <div key={a.id} className="flex items-center justify-between p-3 rounded-lg bg-blue-50/50 border border-blue-100">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                      <div>
                        <p className="font-medium text-sm">{a.candidateName ?? `Candidate #${a.candidateId}`}</p>
                        <p className="text-xs text-muted-foreground">{a.jobTitle} — {a.roundType} round</p>
                      </div>
                    </div>
                    <Badge variant="outline" className="bg-blue-50 border-blue-200 text-blue-700 text-xs">Live</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Scheduled Exams */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Upcoming Scheduled Exams</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">
                {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Candidate</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Job Role</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Round</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Scheduled</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Duration</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {upcoming.map((a) => (
                    <tr key={a.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3 font-medium">{a.candidateName ?? `#${a.candidateId}`}</td>
                      <td className="px-4 py-3 text-muted-foreground">{a.jobTitle ?? `Job #${a.jobId}`}</td>
                      <td className="px-4 py-3 capitalize">{a.roundType}</td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {a.scheduledAt ? new Date(a.scheduledAt).toLocaleString() : "Not set"}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{a.duration ?? 60} min</td>
                      <td className="px-4 py-3">
                        <Link href={`/candidate/assessment/${a.id}`}>
                          <Button variant="outline" size="sm" className="gap-1.5 h-7 text-xs">
                            <Eye className="w-3 h-3" /> Preview
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {upcoming.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center py-10 text-muted-foreground">No scheduled exams</td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        {/* All Assessments */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">All Assessments</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">
                {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Candidate</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Round</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Score</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(assessments ?? []).slice(0, 20).map((a) => (
                    <tr key={a.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3 font-medium">{a.candidateName ?? `#${a.candidateId}`}</td>
                      <td className="px-4 py-3 capitalize">{a.roundType}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <StatusIcon status={a.status} />
                          <span className={`text-xs px-2 py-0.5 rounded-full border capitalize ${statusColors[a.status] ?? ""}`}>
                            {a.status.replace("_", " ")}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium">{a.score !== null ? `${a.score}%` : "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {new Date(a.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                  {(assessments ?? []).length === 0 && (
                    <tr>
                      <td colSpan={5} className="text-center py-10 text-muted-foreground">No assessments yet</td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
