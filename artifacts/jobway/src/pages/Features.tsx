import { motion } from "framer-motion";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Brain, FileText, ClipboardCheck, BarChart3, Shield, Zap,
  Code2, Video, Globe, Users, Timer, Lock
} from "lucide-react";

const features = [
  {
    category: "AI Engine",
    items: [
      { icon: Brain, title: "Resume Intelligence", desc: "Parses PDF and DOCX files to extract skills, technologies, certifications, and years of experience with high accuracy." },
      { icon: Zap, title: "Dynamic Question Generation", desc: "Creates MCQs, coding challenges, scenario-based, and subjective questions personalized to every candidate's profile." },
      { icon: BarChart3, title: "AI Evaluation", desc: "Automatically grades objective answers, evaluates code against test cases, and provides nuanced scoring for subjective responses." },
    ],
  },
  {
    category: "Assessment Platform",
    items: [
      { icon: Timer, title: "Timed Exams", desc: "Configurable exam duration with visible countdown timer, auto-submission on expiry, and real-time progress tracking." },
      { icon: ClipboardCheck, title: "4 Round Types", desc: "Technical, Aptitude, Coding, and HR rounds — each with tailored question banks, difficulty levels, and scoring rubrics." },
      { icon: Code2, title: "Coding Environment", desc: "Built-in code editor with Judge0 integration supporting Python, Java, C++, and JavaScript with live test case evaluation." },
    ],
  },
  {
    category: "Proctoring & Security",
    items: [
      { icon: Shield, title: "Anti-Cheat Controls", desc: "Fullscreen enforcement, tab-switch detection, copy-paste blocking, and keyboard shortcut restrictions during exams." },
      { icon: Video, title: "Webcam Monitoring", desc: "Face detection and multiple-face detection using TensorFlow.js. Flags suspicious behavior for admin review." },
      { icon: Lock, title: "Secure Environment", desc: "Every exam session is isolated. Randomized question order and answer shuffling prevents answer sharing." },
    ],
  },
  {
    category: "Analytics & Reporting",
    items: [
      { icon: BarChart3, title: "Detailed Scorecards", desc: "Per-skill breakdowns, time-per-question analytics, and comparative performance against other candidates." },
      { icon: Users, title: "Candidate Comparison", desc: "Side-by-side comparison of candidates across rounds, skills, and scores to accelerate shortlisting decisions." },
      { icon: Globe, title: "Export & Integrations", desc: "Export reports as PDF or DOC. Integrate with ATS systems via webhooks. Slack notifications for completed exams." },
    ],
  },
];

export default function Features() {
  return (
    <PublicLayout>
      <div className="py-20 px-4">
        <div className="container mx-auto max-w-5xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-16"
          >
            <Badge variant="secondary" className="mb-4 px-4 py-1.5 text-sm border border-primary/20 bg-primary/5 text-primary">
              Platform Features
            </Badge>
            <h1 className="text-5xl font-extrabold tracking-tight mb-4">Built for technical hiring at scale</h1>
            <p className="text-muted-foreground text-xl max-w-2xl mx-auto">
              Every feature in JobWay is designed to reduce manual effort, improve decision quality, and help you hire the best candidates faster.
            </p>
          </motion.div>

          <div className="space-y-16">
            {features.map((group, gi) => (
              <motion.div
                key={gi}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: gi * 0.05 }}
              >
                <h2 className="text-sm font-semibold uppercase tracking-widest text-primary mb-6">{group.category}</h2>
                <div className="grid md:grid-cols-3 gap-5">
                  {group.items.map((item, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.08 }}
                    >
                      <Card className="h-full group hover:border-primary/30 hover:shadow-sm transition-all duration-200">
                        <CardContent className="p-6">
                          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                            <item.icon className="w-5 h-5 text-primary" />
                          </div>
                          <h3 className="font-semibold mb-2">{item.title}</h3>
                          <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
