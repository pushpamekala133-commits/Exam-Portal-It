import { motion } from "framer-motion";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Target, Lightbulb, Heart, TrendingUp } from "lucide-react";

const team = [
  { name: "Arjun Mehta", role: "CEO & Co-Founder", bio: "Former engineering manager at Stripe. Led technical hiring for 200+ engineers over 6 years." },
  { name: "Sasha Kim", role: "CTO & Co-Founder", bio: "Ex-Google engineer. Built AI evaluation systems at scale. PhD in NLP from Carnegie Mellon." },
  { name: "Diego Ramirez", role: "Head of Product", bio: "Previously at Greenhouse and Lever. 8 years building ATS and recruitment tooling products." },
  { name: "Priya Nair", role: "Head of AI", bio: "Led ML teams at LinkedIn Talent Solutions. Expertise in resume parsing, NLP, and skill extraction." },
];

const values = [
  { icon: Target, title: "Precision over volume", desc: "We believe one highly accurate AI question beats ten generic ones. Quality drives every product decision we make." },
  { icon: Lightbulb, title: "Transparency in AI", desc: "We show candidates and employers exactly how scores are calculated. No black boxes. No unexplained decisions." },
  { icon: Heart, title: "Candidate experience", desc: "Hiring is stressful. We design assessments that feel fair, well-crafted, and respectful of the candidate's time." },
  { icon: TrendingUp, title: "Continuous improvement", desc: "Our AI models improve with every assessment. The more companies use JobWay, the smarter the questions get." },
];

export default function About() {
  return (
    <PublicLayout>
      <div className="py-20 px-4">
        <div className="container mx-auto max-w-4xl">
          {/* Hero */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-16"
          >
            <Badge variant="secondary" className="mb-4 px-4 py-1.5 text-sm border border-primary/20 bg-primary/5 text-primary">
              About JobWay
            </Badge>
            <h1 className="text-5xl font-extrabold tracking-tight mb-6">
              We're fixing technical hiring
            </h1>
            <p className="text-muted-foreground text-xl max-w-2xl mx-auto leading-relaxed">
              JobWay was founded in 2023 by a team of engineers and recruiters who were tired of the same problem:
              hiring processes that waste everyone's time and still produce bad outcomes.
            </p>
          </motion.div>

          {/* Story */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="prose prose-lg max-w-none mb-16"
          >
            <Card>
              <CardContent className="p-8">
                <h2 className="text-2xl font-bold mb-4">The problem we set out to solve</h2>
                <div className="space-y-4 text-muted-foreground leading-relaxed">
                  <p>
                    Every engineering manager has sat through a technical interview that was clearly the wrong level for the candidate.
                    Every recruiter has sent the same generic screening questions to every applicant, regardless of their background.
                    And every candidate has answered questions about algorithms they've never used, written by someone who doesn't understand their actual skill set.
                  </p>
                  <p>
                    We believed there was a better way. If AI can read a resume and understand what someone has actually worked on —
                    the languages they know, the systems they've built, the years of experience behind them — it can generate
                    interview questions that actually test those things.
                  </p>
                  <p>
                    That's JobWay. Not a generic question bank. Not a templated quiz platform. An AI that reads every resume
                    and writes every question fresh, for that candidate, for that role.
                  </p>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Values */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-16"
          >
            <h2 className="text-3xl font-bold tracking-tight text-center mb-8">What we believe</h2>
            <div className="grid md:grid-cols-2 gap-5">
              {values.map((v, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                >
                  <Card className="h-full">
                    <CardContent className="p-6">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                        <v.icon className="w-5 h-5 text-primary" />
                      </div>
                      <h3 className="font-semibold mb-2">{v.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{v.desc}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Team */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl font-bold tracking-tight text-center mb-8">The team</h2>
            <div className="grid md:grid-cols-2 gap-5">
              {team.map((member, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                >
                  <Card>
                    <CardContent className="p-6 flex items-start gap-4">
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-lg shrink-0">
                        {member.name.charAt(0)}
                      </div>
                      <div>
                        <h3 className="font-semibold">{member.name}</h3>
                        <p className="text-primary text-sm font-medium mb-2">{member.role}</p>
                        <p className="text-sm text-muted-foreground leading-relaxed">{member.bio}</p>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </PublicLayout>
  );
}
