import { useState, useRef } from "react";
import { motion } from "framer-motion";
import { CandidateLayout } from "@/components/layout/CandidateLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useUploadResume, getListCandidatesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Upload, FileText, CheckCircle, Brain, Cpu, GraduationCap, Folder, Award } from "lucide-react";

const DEMO_CANDIDATE_ID = 1;

export default function CandidateResume() {
  const [dragOver, setDragOver] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [parsed, setParsed] = useState<{
    skills: string[];
    experience: number;
    education: string[];
    certifications: string[];
    projects: string[];
    technologies: string[];
    summary: string;
  } | null>(null);
  const [parsing, setParsing] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const uploadMutation = useUploadResume();

  const handleFile = (f: File) => {
    if (!f.name.match(/\.(pdf|docx|doc)$/i)) {
      toast({ title: "Unsupported file type", description: "Please upload a PDF or DOCX file", variant: "destructive" });
      return;
    }
    setFile(f);
    setParsed(null);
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
        return p + Math.random() * 15;
      });
    }, 200);
    return interval;
  };

  const handleUpload = async () => {
    if (!file) return;
    setParsing(true);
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
              setParsed(data);
              setParsing(false);
              queryClient.invalidateQueries({ queryKey: getListCandidatesQueryKey() });
              toast({ title: "Resume parsed successfully" });
            }, 400);
          },
          onError: () => {
            clearInterval(interval);
            setParsing(false);
            setProgress(0);
            toast({ title: "Upload failed", variant: "destructive" });
          },
        }
      );
    };
    reader.readAsDataURL(file);
  };

  return (
    <CandidateLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Upload Resume</h1>
          <p className="text-muted-foreground text-sm mt-1">
            AI will extract your skills, experience, and qualifications to personalize your assessments.
          </p>
        </div>

        {/* Upload Area */}
        {!parsed && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            <Card>
              <CardContent className="p-6 space-y-4">
                <div
                  className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
                    dragOver
                      ? "border-primary bg-primary/5"
                      : file
                      ? "border-green-400 bg-green-50/50"
                      : "border-border hover:border-primary/50 hover:bg-muted/40"
                  }`}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileRef.current?.click()}
                >
                  {file ? (
                    <div className="flex flex-col items-center gap-3">
                      <FileText className="w-12 h-12 text-green-500" />
                      <p className="font-semibold text-green-700">{file.name}</p>
                      <p className="text-sm text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
                      <p className="text-xs text-muted-foreground">Click to select a different file</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-3">
                      <Upload className="w-12 h-12 text-muted-foreground/50" />
                      <div>
                        <p className="font-semibold">Drop your resume here or click to browse</p>
                        <p className="text-sm text-muted-foreground mt-1">PDF, DOC, or DOCX — max 10MB</p>
                      </div>
                    </div>
                  )}
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".pdf,.doc,.docx"
                    className="hidden"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
                  />
                </div>

                {parsing && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground flex items-center gap-2">
                        <Brain className="w-4 h-4 text-primary animate-pulse" />
                        AI is analyzing your resume...
                      </span>
                      <span className="font-medium">{Math.round(progress)}%</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                    <div className="text-xs text-muted-foreground">
                      {progress < 30 ? "Extracting text content..." : progress < 60 ? "Identifying skills and technologies..." : progress < 85 ? "Analyzing experience and education..." : "Finalizing analysis..."}
                    </div>
                  </div>
                )}

                {file && !parsing && (
                  <Button onClick={handleUpload} className="w-full gap-2" disabled={uploadMutation.isPending}>
                    <Brain className="w-4 h-4" />
                    Analyze Resume with AI
                  </Button>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Parsed Results */}
        {parsed && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-5"
          >
            <div className="flex items-center gap-3 p-4 rounded-xl bg-green-50 border border-green-200">
              <CheckCircle className="w-5 h-5 text-green-600" />
              <div>
                <p className="font-semibold text-green-800">Resume analyzed successfully</p>
                <p className="text-sm text-green-600">AI extracted your profile data. You're ready to take assessments.</p>
              </div>
            </div>

            {parsed.summary && (
              <Card>
                <CardContent className="p-5">
                  <h3 className="font-semibold mb-2 text-sm">Professional Summary</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{parsed.summary}</p>
                </CardContent>
              </Card>
            )}

            <div className="grid md:grid-cols-2 gap-4">
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Cpu className="w-4 h-4 text-primary" />
                    <h3 className="font-semibold text-sm">Extracted Skills</h3>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {parsed.skills.map((s) => (
                      <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <GraduationCap className="w-4 h-4 text-primary" />
                    <h3 className="font-semibold text-sm">Education</h3>
                  </div>
                  <ul className="space-y-1">
                    {parsed.education.map((e, i) => (
                      <li key={i} className="text-sm text-muted-foreground">{e}</li>
                    ))}
                  </ul>
                  <div className="mt-3 pt-3 border-t">
                    <span className="text-sm font-medium">{parsed.experience} years</span>
                    <span className="text-xs text-muted-foreground ml-1">experience</span>
                  </div>
                </CardContent>
              </Card>

              {parsed.certifications.length > 0 && (
                <Card>
                  <CardContent className="p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <Award className="w-4 h-4 text-primary" />
                      <h3 className="font-semibold text-sm">Certifications</h3>
                    </div>
                    <ul className="space-y-1">
                      {parsed.certifications.map((c, i) => (
                        <li key={i} className="text-sm text-muted-foreground flex items-center gap-2">
                          <CheckCircle className="w-3 h-3 text-green-500 shrink-0" /> {c}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {parsed.projects.length > 0 && (
                <Card>
                  <CardContent className="p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <Folder className="w-4 h-4 text-primary" />
                      <h3 className="font-semibold text-sm">Projects</h3>
                    </div>
                    <ul className="space-y-1">
                      {parsed.projects.map((p, i) => (
                        <li key={i} className="text-sm text-muted-foreground">{p}</li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}
            </div>

            <div className="flex gap-3">
              <Button variant="outline" onClick={() => { setParsed(null); setFile(null); }}>
                Upload Different Resume
              </Button>
              <a href="/candidate/interview-select">
                <Button className="gap-2">
                  Continue to Assessment Selection <CheckCircle className="w-4 h-4" />
                </Button>
              </a>
            </div>
          </motion.div>
        )}
      </div>
    </CandidateLayout>
  );
}
