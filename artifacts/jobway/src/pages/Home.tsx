import { Link } from "wouter";
import { motion } from "framer-motion";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Brain, FileText, ClipboardCheck, BarChart3, Shield, Zap,
  CheckCircle, ArrowRight, Star, Users, TrendingUp, Clock
} from "lucide-react";

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5 }
};

const stagger = {
  animate: { transition: { staggerChildren: 0.1 } }
};

export default function Home() {
  return (
    <PublicLayout>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-background via-background to-primary/5 py-28 px-4">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_hsl(var(--primary)/0.12)_0%,_transparent_60%)]" />
        <div className="container mx-auto max-w-5xl text-center relative">
          <motion.div {...fadeUp}>
            <Badge variant="secondary" className="mb-6 px-4 py-1.5 text-sm font-medium border border-primary/20 bg-primary/5 text-primary">
              AI-Powered Hiring Platform
            </Badge>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-5xl md:text-7xl font-extrabold tracking-tight leading-[1.08] mb-6"
          >
            Hire smarter with{" "}
            <span className="text-primary">AI-driven</span>{" "}
            assessments
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            Upload a resume. Select a round. Get personalized AI-generated questions instantly.
            Automate your entire technical hiring pipeline — no manual effort required.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <Link href="/admin/dashboard">
              <Button size="lg" className="px-8 h-12 text-base font-semibold shadow-lg shadow-primary/25">
                Start Hiring Free <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
            <Link href="/candidate/dashboard">
              <Button size="lg" variant="outline" className="px-8 h-12 text-base font-semibold">
                Take an Assessment
              </Button>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-16 flex items-center justify-center gap-8 text-sm text-muted-foreground"
          >
            {[
              { icon: Users, text: "5,000+ candidates assessed" },
              { icon: TrendingUp, text: "92% hiring accuracy" },
              { icon: Clock, text: "10x faster screening" },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-2">
                <item.icon className="w-4 h-4 text-primary" />
                <span>{item.text}</span>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24 px-4 bg-muted/30">
        <div className="container mx-auto max-w-5xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold tracking-tight mb-4">How JobWay works</h2>
            <p className="text-muted-foreground text-lg max-w-xl mx-auto">
              From resume upload to AI evaluation — the entire hiring pipeline in four steps.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-4 gap-6">
            {[
              { step: "01", icon: FileText, title: "Upload Resume", desc: "Candidate uploads PDF or DOCX. AI extracts skills, experience, and technology stack automatically." },
              { step: "02", icon: Brain, title: "AI Generates Questions", desc: "Based on extracted skills and job role, AI creates personalized technical, aptitude, or coding questions." },
              { step: "03", icon: ClipboardCheck, title: "Take Assessment", desc: "Candidate completes the proctored online exam with timer, auto-save, and anti-cheat controls." },
              { step: "04", icon: BarChart3, title: "Get Insights", desc: "Receive detailed scorecards, skill-gap analysis, and AI recommendations for hiring decisions." },
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <Card className="h-full border border-border/60 hover:border-primary/30 hover:shadow-md transition-all duration-200">
                  <CardContent className="p-6">
                    <div className="text-4xl font-black text-primary/10 mb-3">{item.step}</div>
                    <item.icon className="w-8 h-8 text-primary mb-3" />
                    <h3 className="font-semibold text-base mb-2">{item.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 px-4">
        <div className="container mx-auto max-w-5xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold tracking-tight mb-4">Everything you need to hire well</h2>
            <p className="text-muted-foreground text-lg max-w-xl mx-auto">
              A complete platform for technical interviews, aptitude rounds, and coding assessments.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              { icon: Brain, title: "AI Question Generation", desc: "Dynamically generates MCQs, coding problems, and scenario questions tailored to each candidate's resume." },
              { icon: Shield, title: "Anti-Cheat Proctoring", desc: "Fullscreen enforcement, tab-switch detection, webcam monitoring, and copy-paste blocking." },
              { icon: Zap, title: "Instant Evaluation", desc: "Auto-grading for MCQs and coding tests. AI evaluates subjective answers and provides detailed feedback." },
              { icon: BarChart3, title: "Detailed Analytics", desc: "Skill-gap analysis, performance reports, candidate comparison, and hiring funnel metrics." },
              { icon: ClipboardCheck, title: "4 Round Types", desc: "Technical, Aptitude, Coding, and HR rounds — each with customized question banks and scoring." },
              { icon: FileText, title: "Resume Intelligence", desc: "Parses PDF and DOCX resumes to extract skills, technologies, certifications, and experience levels." },
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
              >
                <Card className="h-full group hover:border-primary/30 hover:shadow-md transition-all duration-200">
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
        </div>
      </section>

      {/* Social Proof */}
      <section className="py-20 px-4 bg-muted/30">
        <div className="container mx-auto max-w-5xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl font-bold tracking-tight mb-3">Trusted by engineering teams</h2>
            <div className="flex justify-center gap-1 mb-2">
              {[...Array(5)].map((_, i) => <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />)}
            </div>
            <p className="text-muted-foreground">4.9/5 average rating from 200+ engineering teams</p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              { name: "Priya Singh", role: "Engineering Manager, FinTech Co.", text: "JobWay cut our screening time from 2 weeks to 2 days. The AI-generated questions are remarkably accurate to what we'd ask manually." },
              { name: "Daniel Park", role: "CTO, SaaS Startup", text: "We've screened 300+ candidates without a single manual question written. The coding assessment quality is outstanding." },
              { name: "Ananya Gupta", role: "HR Director, Enterprise Tech", text: "The proctoring features gave us confidence in the integrity of our remote assessments. Game-changer for distributed hiring." },
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <Card className="h-full">
                  <CardContent className="p-6">
                    <div className="flex gap-1 mb-3">
                      {[...Array(5)].map((_, j) => <Star key={j} className="w-4 h-4 fill-yellow-400 text-yellow-400" />)}
                    </div>
                    <p className="text-sm text-muted-foreground mb-4 leading-relaxed italic">"{item.text}"</p>
                    <div>
                      <p className="font-semibold text-sm">{item.name}</p>
                      <p className="text-xs text-muted-foreground">{item.role}</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="py-24 px-4">
        <div className="container mx-auto max-w-4xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl font-bold tracking-tight mb-4">Simple, transparent pricing</h2>
            <p className="text-muted-foreground text-lg mb-10">Start free. Scale as you grow.</p>

            <div className="grid md:grid-cols-3 gap-6 text-left">
              {[
                { plan: "Starter", price: "$0", period: "/month", desc: "For small teams getting started", features: ["5 assessments/month", "Basic AI questions", "Email reports", "1 job role"], highlight: false },
                { plan: "Professional", price: "$99", period: "/month", desc: "For growing engineering teams", features: ["Unlimited assessments", "Advanced AI generation", "Coding rounds + Judge0", "AI proctoring", "Custom job roles", "Slack integration"], highlight: true },
                { plan: "Enterprise", price: "Custom", period: "", desc: "For large-scale hiring pipelines", features: ["Everything in Pro", "Dedicated support", "SSO / SAML", "Custom AI models", "White-label option", "SLA guarantee"], highlight: false },
              ].map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                >
                  <Card className={`h-full relative ${item.highlight ? "border-primary shadow-lg shadow-primary/10 ring-1 ring-primary/20" : "border-border"}`}>
                    {item.highlight && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <Badge className="px-3 py-1 text-xs font-semibold">Most Popular</Badge>
                      </div>
                    )}
                    <CardContent className="p-6">
                      <h3 className="font-bold text-lg mb-1">{item.plan}</h3>
                      <div className="mb-2">
                        <span className="text-3xl font-black">{item.price}</span>
                        <span className="text-muted-foreground text-sm">{item.period}</span>
                      </div>
                      <p className="text-sm text-muted-foreground mb-5">{item.desc}</p>
                      <ul className="space-y-2 mb-6">
                        {item.features.map((f, j) => (
                          <li key={j} className="flex items-center gap-2 text-sm">
                            <CheckCircle className="w-4 h-4 text-primary shrink-0" />
                            {f}
                          </li>
                        ))}
                      </ul>
                      <Link href="/admin/dashboard">
                        <Button variant={item.highlight ? "default" : "outline"} className="w-full">
                          {item.plan === "Enterprise" ? "Contact Sales" : "Get Started"}
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-4 bg-primary text-primary-foreground">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="container mx-auto max-w-3xl text-center"
        >
          <h2 className="text-4xl font-bold tracking-tight mb-4">Ready to transform your hiring?</h2>
          <p className="text-primary-foreground/80 text-lg mb-8">
            Join 500+ companies that have automated their technical screening with JobWay.
          </p>
          <Link href="/admin/dashboard">
            <Button size="lg" variant="secondary" className="px-10 h-12 text-base font-semibold">
              Get Started — It's Free <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </Link>
        </motion.div>
      </section>
    </PublicLayout>
  );
}
