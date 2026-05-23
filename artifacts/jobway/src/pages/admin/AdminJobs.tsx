import { useState } from "react";
import { motion } from "framer-motion";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useListJobs, useCreateJob, useDeleteJob, useUpdateJob,
  getListJobsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Plus, Trash2, Pencil, Briefcase, Building, TrendingUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AdminJobs() {
  const [showCreate, setShowCreate] = useState(false);
  const [editJob, setEditJob] = useState<{ id: number; title: string; description: string; department?: string | null; level?: string | null } | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: jobs, isLoading } = useListJobs();
  const createMutation = useCreateJob();
  const deleteMutation = useDeleteJob();
  const updateMutation = useUpdateJob();

  const { register, handleSubmit, reset, setValue } = useForm<{ title: string; description: string; department: string; level: string; requirements: string }>();

  const onSubmit = (data: { title: string; description: string; department: string; level: string; requirements: string }) => {
    const payload = {
      title: data.title,
      description: data.description,
      department: data.department,
      level: data.level,
      requirements: data.requirements ? data.requirements.split(",").map((s) => s.trim()).filter(Boolean) : [],
    };

    if (editJob) {
      updateMutation.mutate({ id: editJob.id, data: payload }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListJobsQueryKey() });
          toast({ title: "Job updated" });
          setEditJob(null);
          reset();
        },
      });
    } else {
      createMutation.mutate({ data: payload }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListJobsQueryKey() });
          toast({ title: "Job created" });
          setShowCreate(false);
          reset();
        },
      });
    }
  };

  const openEdit = (job: typeof editJob) => {
    setEditJob(job);
    if (job) {
      setValue("title", job.title);
      setValue("description", job.description);
      setValue("department", job.department ?? "");
      setValue("level", job.level ?? "");
    }
  };

  const handleDelete = (id: number) => {
    deleteMutation.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListJobsQueryKey() });
        toast({ title: "Job deleted" });
      },
    });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Job Roles</h1>
            <p className="text-muted-foreground text-sm mt-1">{jobs?.length ?? 0} active positions</p>
          </div>
          <Button onClick={() => setShowCreate(true)} className="gap-2">
            <Plus className="w-4 h-4" /> New Job Role
          </Button>
        </div>

        {isLoading ? (
          <div className="grid md:grid-cols-2 gap-4">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-48 w-full" />)}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {(jobs ?? []).map((job, i) => (
              <motion.div
                key={job.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07 }}
              >
                <Card className="h-full hover:border-primary/30 hover:shadow-sm transition-all">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                          <Briefcase className="w-4 h-4 text-primary" />
                        </div>
                        <div>
                          <h3 className="font-semibold leading-snug">{job.title}</h3>
                          <div className="flex items-center gap-2 mt-1">
                            {job.department && (
                              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                <Building className="w-3 h-3" /> {job.department}
                              </span>
                            )}
                            {job.level && (
                              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                <TrendingUp className="w-3 h-3" /> {job.level}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <Badge variant={job.isActive ? "default" : "secondary"} className="text-xs shrink-0">
                        {job.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0 space-y-3">
                    <p className="text-sm text-muted-foreground line-clamp-2">{job.description}</p>
                    <div className="flex flex-wrap gap-1">
                      {(job.requirements ?? []).slice(0, 5).map((r) => (
                        <Badge key={r} variant="secondary" className="text-xs px-1.5">{r}</Badge>
                      ))}
                      {(job.requirements ?? []).length > 5 && (
                        <Badge variant="secondary" className="text-xs px-1.5">+{(job.requirements ?? []).length - 5}</Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <Button
                        variant="outline" size="sm" className="gap-1.5 h-8"
                        onClick={() => openEdit({ id: job.id, title: job.title, description: job.description, department: job.department, level: job.level })}
                      >
                        <Pencil className="w-3.5 h-3.5" /> Edit
                      </Button>
                      <Button
                        variant="ghost" size="sm"
                        className="gap-1.5 h-8 text-destructive hover:text-destructive"
                        onClick={() => handleDelete(job.id)}
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
            {(jobs ?? []).length === 0 && (
              <div className="col-span-2 text-center py-16 text-muted-foreground">
                No job roles yet. Create your first one.
              </div>
            )}
          </div>
        )}
      </div>

      <Dialog open={showCreate || !!editJob} onOpenChange={(open) => { if (!open) { setShowCreate(false); setEditJob(null); reset(); } }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editJob ? "Edit Job Role" : "Create Job Role"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Job Title</Label>
              <Input {...register("title", { required: true })} placeholder="Senior Frontend Developer" />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea {...register("description", { required: true })} placeholder="Describe the role..." rows={3} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Department</Label>
                <Input {...register("department")} placeholder="Engineering" />
              </div>
              <div className="space-y-2">
                <Label>Level</Label>
                <Input {...register("level")} placeholder="Senior / Mid-Level" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Requirements (comma-separated)</Label>
              <Input {...register("requirements")} placeholder="React.js, TypeScript, Node.js" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => { setShowCreate(false); setEditJob(null); reset(); }}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                {editJob ? "Update Job" : "Create Job"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
