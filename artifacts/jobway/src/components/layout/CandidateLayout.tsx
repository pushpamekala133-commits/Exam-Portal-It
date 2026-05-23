import React from "react";
import { Link, useLocation } from "wouter";
import { MonitorPlay, UserCircle, FileText, CheckSquare, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CandidateLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const isAssessmentMode = location.includes("/assessment/") && !location.includes("/results/");

  if (isAssessmentMode) {
    return <div className="min-h-screen bg-background">{children}</div>;
  }

  const navItems = [
    { href: "/candidate/dashboard", icon: UserCircle, label: "Dashboard" },
    { href: "/candidate/resume", icon: FileText, label: "Resume" },
    { href: "/candidate/interview-select", icon: CheckSquare, label: "Assessments" },
  ];

  return (
    <div className="min-h-screen bg-muted/20 flex flex-col">
      <header className="sticky top-0 z-40 border-b bg-background h-16">
        <div className="container mx-auto px-4 h-full flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2 font-bold text-xl tracking-tight text-primary">
              <MonitorPlay className="w-6 h-6" />
              JobWay
            </Link>
            
            <nav className="hidden md:flex items-center gap-6">
              {navItems.map(item => {
                const isActive = location === item.href || location.startsWith(`${item.href}/`);
                return (
                  <Link 
                    key={item.href} 
                    href={item.href} 
                    className={`flex items-center gap-2 text-sm font-medium transition-colors py-5 border-b-2 ${
                      isActive 
                        ? "border-primary text-primary" 
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <item.icon className="w-4 h-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="text-sm font-medium hidden md:block">
              Welcome, <span className="text-primary">Alex Candidate</span>
            </div>
            <Link href="/">
              <Button variant="ghost" size="icon" className="text-muted-foreground" title="Log out">
                <LogOut className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-8">
        {children}
      </main>
    </div>
  );
}
