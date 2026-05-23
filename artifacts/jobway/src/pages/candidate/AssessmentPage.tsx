import { useState, useEffect, useCallback } from "react";
import { useParams, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { CandidateLayout } from "@/components/layout/CandidateLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useGetAssessment, useSubmitAssessment, getListAssessmentsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Clock, ChevronLeft, ChevronRight, Send, AlertTriangle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

function formatTime(s: number) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export default function AssessmentPage() {
  const params = useParams<{ id: string }>();
  const assessmentId = Number(params.id);
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: assessment, isLoading } = useGetAssessment(assessmentId, {
    query: { enabled: !!assessmentId }
  });

  const questions = assessment?.questions ?? [];
  const totalSeconds = (assessment?.duration ?? 60) * 60;

  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [timeLeft, setTimeLeft] = useState(totalSeconds);
  const [showConfirm, setShowConfirm] = useState(false);
  const submitMutation = useSubmitAssessment();

  useEffect(() => {
    if (assessment?.duration) {
      setTimeLeft(assessment.duration * 60);
    }
  }, [assessment?.duration]);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(interval);
          handleSubmit();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = useCallback(() => {
    const answerList = questions.map((q) => ({
      questionId: q.id,
      answer: answers[q.id] ?? "",
    }));

    submitMutation.mutate(
      { id: assessmentId, data: { answers: answerList } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAssessmentsQueryKey() });
          navigate(`/candidate/results/${assessmentId}`);
        },
        onError: () => {
          toast({ title: "Submission failed. Please try again.", variant: "destructive" });
        },
      }
    );
  }, [assessmentId, answers, questions]);

  const progress = questions.length > 0 ? ((current + 1) / questions.length) * 100 : 0;
  const answered = Object.keys(answers).length;
  const q = questions[current];

  const timerColor = timeLeft < 300 ? "text-red-500" : timeLeft < 600 ? "text-yellow-500" : "text-foreground";

  if (isLoading) {
    return (
      <CandidateLayout>
        <div className="max-w-2xl mx-auto space-y-4">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </CandidateLayout>
    );
  }

  if (!assessment || questions.length === 0) {
    return (
      <CandidateLayout>
        <div className="max-w-2xl mx-auto text-center py-20">
          <AlertTriangle className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">No questions available</h2>
          <p className="text-muted-foreground">Questions may still be generating. Please try again in a moment.</p>
          <Button variant="outline" className="mt-4" onClick={() => window.location.reload()}>Refresh</Button>
        </div>
      </CandidateLayout>
    );
  }

  return (
    <CandidateLayout>
      <div className="max-w-2xl mx-auto space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold capitalize">{assessment.roundType} Round</h1>
            <p className="text-sm text-muted-foreground">{assessment.jobTitle ?? "Assessment"} · {questions.length} questions</p>
          </div>
          <div className={`flex items-center gap-2 text-lg font-mono font-bold ${timerColor}`}>
            <Clock className="w-5 h-5" />
            {formatTime(timeLeft)}
          </div>
        </div>

        {/* Progress */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Question {current + 1} of {questions.length}</span>
            <span>{answered} answered</span>
          </div>
          <Progress value={progress} className="h-1.5" />
        </div>

        {/* Question Card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={current}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.2 }}
          >
            <Card>
              <CardContent className="p-6 space-y-5">
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0 mt-0.5">
                    {current + 1}
                  </div>
                  <div className="flex-1">
                    <div className="flex flex-wrap gap-2 mb-3">
                      <Badge variant="secondary" className="text-xs capitalize">{q.type}</Badge>
                      <Badge
                        variant="outline"
                        className={`text-xs ${q.difficulty === "hard" ? "border-red-200 text-red-600" : q.difficulty === "medium" ? "border-yellow-200 text-yellow-600" : "border-green-200 text-green-600"}`}
                      >
                        {q.difficulty}
                      </Badge>
                      {q.topic && <Badge variant="outline" className="text-xs">{q.topic}</Badge>}
                      <span className="text-xs text-muted-foreground">{q.points} pts</span>
                    </div>
                    <p className="text-base font-medium leading-relaxed">{q.questionText}</p>
                  </div>
                </div>

                {q.type === "mcq" && q.options && q.options.length > 0 ? (
                  <div className="space-y-2 ml-10">
                    {q.options.map((option, i) => (
                      <label
                        key={i}
                        className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                          answers[q.id] === option
                            ? "border-primary bg-primary/5"
                            : "border-border hover:border-primary/40 hover:bg-muted/40"
                        }`}
                      >
                        <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          answers[q.id] === option ? "border-primary" : "border-muted-foreground"
                        }`}>
                          {answers[q.id] === option && (
                            <div className="w-2 h-2 rounded-full bg-primary" />
                          )}
                        </div>
                        <input
                          type="radio"
                          name={`q-${q.id}`}
                          value={option}
                          checked={answers[q.id] === option}
                          onChange={() => setAnswers((a) => ({ ...a, [q.id]: option }))}
                          className="sr-only"
                        />
                        <span className="text-sm">{option}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <div className="ml-10">
                    <Textarea
                      placeholder={q.type === "coding" ? "Write your code here..." : "Type your answer here..."}
                      className="min-h-[140px] font-mono text-sm"
                      value={answers[q.id] ?? ""}
                      onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </AnimatePresence>

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            onClick={() => setCurrent((c) => Math.max(0, c - 1))}
            disabled={current === 0}
            className="gap-2"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </Button>

          {/* Question dots */}
          <div className="flex gap-1">
            {questions.map((qs, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className={`w-2 h-2 rounded-full transition-colors ${
                  i === current ? "bg-primary" : answers[qs.id] ? "bg-primary/40" : "bg-muted-foreground/30"
                }`}
              />
            ))}
          </div>

          {current < questions.length - 1 ? (
            <Button onClick={() => setCurrent((c) => Math.min(questions.length - 1, c + 1))} className="gap-2">
              Next <ChevronRight className="w-4 h-4" />
            </Button>
          ) : (
            <Button onClick={() => setShowConfirm(true)} className="gap-2 bg-green-600 hover:bg-green-700">
              <Send className="w-4 h-4" /> Submit
            </Button>
          )}
        </div>
      </div>

      {/* Submit Confirm Dialog */}
      <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit Assessment?</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-sm text-muted-foreground">
              You've answered <strong>{answered}</strong> of <strong>{questions.length}</strong> questions.
              {answered < questions.length && (
                <span className="text-yellow-600"> {questions.length - answered} questions are unanswered.</span>
              )}
            </p>
            <p className="text-sm text-muted-foreground">Once submitted, you cannot modify your answers.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirm(false)}>Go Back</Button>
            <Button
              onClick={() => { setShowConfirm(false); handleSubmit(); }}
              disabled={submitMutation.isPending}
              className="gap-2"
            >
              <Send className="w-4 h-4" />
              {submitMutation.isPending ? "Submitting..." : "Submit Now"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </CandidateLayout>
  );
}
