import { Link } from "wouter";
import { motion } from "framer-motion";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, X } from "lucide-react";

const plans = [
  {
    name: "Starter",
    price: "$0",
    period: "/month",
    desc: "Perfect for small teams trying out AI-driven hiring.",
    highlight: false,
    features: [
      { text: "5 assessments/month", included: true },
      { text: "Basic AI question generation", included: true },
      { text: "Technical & Aptitude rounds", included: true },
      { text: "Email score reports", included: true },
      { text: "1 active job role", included: true },
      { text: "Coding round (Judge0)", included: false },
      { text: "AI proctoring", included: false },
      { text: "Custom job roles", included: false },
      { text: "Priority support", included: false },
    ],
    cta: "Get Started Free",
    ctaVariant: "outline" as const,
  },
  {
    name: "Professional",
    price: "$99",
    period: "/month",
    desc: "For growing engineering teams that need the full hiring pipeline.",
    highlight: true,
    features: [
      { text: "Unlimited assessments", included: true },
      { text: "Advanced AI generation", included: true },
      { text: "All 4 round types", included: true },
      { text: "Coding round (Judge0)", included: true },
      { text: "AI proctoring & webcam", included: true },
      { text: "Unlimited job roles", included: true },
      { text: "Skill-gap analysis reports", included: true },
      { text: "Slack integration", included: true },
      { text: "Priority email support", included: true },
    ],
    cta: "Start Pro Trial",
    ctaVariant: "default" as const,
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "",
    desc: "For large organizations with complex, high-volume hiring needs.",
    highlight: false,
    features: [
      { text: "Everything in Professional", included: true },
      { text: "Dedicated success manager", included: true },
      { text: "SSO / SAML integration", included: true },
      { text: "Custom AI model fine-tuning", included: true },
      { text: "White-label option", included: true },
      { text: "ATS integration (Greenhouse, Lever)", included: true },
      { text: "Custom SLA & uptime guarantee", included: true },
      { text: "On-premise deployment option", included: true },
      { text: "24/7 phone support", included: true },
    ],
    cta: "Contact Sales",
    ctaVariant: "outline" as const,
  },
];

const faq = [
  { q: "Is the free plan really free?", a: "Yes — no credit card required. You get 5 assessments per month on the Starter plan indefinitely." },
  { q: "Can I upgrade or downgrade at any time?", a: "Absolutely. You can change your plan at any time. Upgrades take effect immediately; downgrades at the end of your billing period." },
  { q: "How does the AI question generation work?", a: "Our AI analyzes the candidate's resume text to extract skills and experience, then generates questions calibrated to those exact topics and the job description you provide." },
  { q: "Does the proctoring work on all browsers?", a: "AI proctoring (webcam, tab-switch, fullscreen) works on Chrome, Firefox, and Edge. Safari has limited webcam support." },
  { q: "What coding languages are supported?", a: "Python, Java, JavaScript, C++, Go, and Ruby via Judge0. We're adding more languages quarterly." },
];

export default function Pricing() {
  return (
    <PublicLayout>
      <div className="py-20 px-4">
        <div className="container mx-auto max-w-5xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-14"
          >
            <Badge variant="secondary" className="mb-4 px-4 py-1.5 text-sm border border-primary/20 bg-primary/5 text-primary">
              Pricing
            </Badge>
            <h1 className="text-5xl font-extrabold tracking-tight mb-4">Simple, honest pricing</h1>
            <p className="text-muted-foreground text-xl max-w-xl mx-auto">
              No hidden fees. No per-seat charges. Just straightforward pricing that scales with your hiring.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6 mb-20">
            {plans.map((plan, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <Card className={`h-full relative ${plan.highlight ? "border-primary shadow-xl shadow-primary/10 ring-1 ring-primary/20" : ""}`}>
                  {plan.highlight && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                      <Badge className="px-4 py-1 shadow-sm">Most Popular</Badge>
                    </div>
                  )}
                  <CardContent className="p-7">
                    <h3 className="font-bold text-xl mb-1">{plan.name}</h3>
                    <div className="mb-2">
                      <span className="text-4xl font-black">{plan.price}</span>
                      <span className="text-muted-foreground">{plan.period}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mb-6 leading-relaxed">{plan.desc}</p>
                    <Link href="/admin/dashboard">
                      <Button variant={plan.ctaVariant} className="w-full mb-7 font-semibold">
                        {plan.cta}
                      </Button>
                    </Link>
                    <ul className="space-y-3">
                      {plan.features.map((f, j) => (
                        <li key={j} className="flex items-start gap-2.5 text-sm">
                          {f.included ? (
                            <CheckCircle className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                          ) : (
                            <X className="w-4 h-4 text-muted-foreground/40 mt-0.5 shrink-0" />
                          )}
                          <span className={f.included ? "" : "text-muted-foreground/50"}>{f.text}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* FAQ */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl font-bold tracking-tight text-center mb-10">Frequently asked questions</h2>
            <div className="grid md:grid-cols-2 gap-6">
              {faq.map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.07 }}
                >
                  <Card>
                    <CardContent className="p-5">
                      <h3 className="font-semibold mb-2">{item.q}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{item.a}</p>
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
