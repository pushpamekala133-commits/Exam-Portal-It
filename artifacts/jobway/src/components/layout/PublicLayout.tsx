import React from "react";
import { Link, useLocation } from "wouter";
import { MonitorPlay } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-background selection:bg-primary/20">
      <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <a href="http://localhost:3000" className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors">
              ← ExamPortal
            </a>
            <Link href="/" className="flex items-center gap-2 font-bold text-xl tracking-tight text-primary">
              <MonitorPlay className="w-6 h-6" />
              JobWay
            </Link>
          </div>
          
          <nav className="hidden md:flex items-center gap-8">
            <Link href="/features" className={`text-sm font-medium transition-colors hover:text-primary ${location === '/features' ? 'text-primary' : 'text-muted-foreground'}`}>
              Features
            </Link>
            <Link href="/pricing" className={`text-sm font-medium transition-colors hover:text-primary ${location === '/pricing' ? 'text-primary' : 'text-muted-foreground'}`}>
              Pricing
            </Link>
            <Link href="/about" className={`text-sm font-medium transition-colors hover:text-primary ${location === '/about' ? 'text-primary' : 'text-muted-foreground'}`}>
              About
            </Link>
          </nav>
          
          <div className="flex items-center gap-4">
            <Link href="/candidate/dashboard">
              <Button variant="ghost" className="font-medium">Candidate Login</Button>
            </Link>
            <Link href="/admin/dashboard">
              <Button className="font-medium">HR / Admin Portal</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col">
        {children}
      </main>
      
      <footer className="border-t bg-muted/30 py-12 mt-auto">
        <div className="container mx-auto px-4 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-4">
            <div className="flex items-center gap-2 font-bold text-xl tracking-tight text-primary">
              <MonitorPlay className="w-5 h-5" />
              JobWay
            </div>
            <p className="text-sm text-muted-foreground pr-4">
              AI-powered technical assessments that automate hiring and eliminate bias.
            </p>
          </div>
          
          <div>
            <h4 className="font-medium mb-4">Product</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/features" className="hover:text-primary transition-colors">Features</Link></li>
              <li><Link href="/pricing" className="hover:text-primary transition-colors">Pricing</Link></li>
              <li><Link href="/candidate/dashboard" className="hover:text-primary transition-colors">For Candidates</Link></li>
              <li><Link href="/admin/dashboard" className="hover:text-primary transition-colors">For HR Teams</Link></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-medium mb-4">Company</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/about" className="hover:text-primary transition-colors">About Us</Link></li>
              <li><a href="#" className="hover:text-primary transition-colors">Careers</a></li>
              <li><a href="#" className="hover:text-primary transition-colors">Blog</a></li>
              <li><a href="#" className="hover:text-primary transition-colors">Contact</a></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-medium mb-4">Legal</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><a href="#" className="hover:text-primary transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-primary transition-colors">Terms of Service</a></li>
              <li><a href="#" className="hover:text-primary transition-colors">Cookie Policy</a></li>
            </ul>
          </div>
        </div>
        
        <div className="container mx-auto px-4 mt-12 pt-8 border-t text-sm text-muted-foreground flex flex-col md:flex-row items-center justify-between">
          <p>© {new Date().getFullYear()} JobWay Technologies Inc. All rights reserved.</p>
          <div className="flex gap-4 mt-4 md:mt-0">
            <a href="#" className="hover:text-primary transition-colors">Twitter</a>
            <a href="#" className="hover:text-primary transition-colors">LinkedIn</a>
            <a href="#" className="hover:text-primary transition-colors">GitHub</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
