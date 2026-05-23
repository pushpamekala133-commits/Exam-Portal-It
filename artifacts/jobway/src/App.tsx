import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import Home from "@/pages/Home";
import Features from "@/pages/Features";
import Pricing from "@/pages/Pricing";
import About from "@/pages/About";

import CandidateDashboard from "@/pages/candidate/CandidateDashboard";
import CandidateResume from "@/pages/candidate/CandidateResume";
import InterviewSelect from "@/pages/candidate/InterviewSelect";
import AssessmentPage from "@/pages/candidate/AssessmentPage";
import ResultsPage from "@/pages/candidate/ResultsPage";

import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminCandidates from "@/pages/admin/AdminCandidates";
import AdminJobs from "@/pages/admin/AdminJobs";
import AdminReports from "@/pages/admin/AdminReports";
import AdminMonitoring from "@/pages/admin/AdminMonitoring";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function Router() {
  return (
    <Switch>
      {/* Public */}
      <Route path="/" component={Home} />
      <Route path="/features" component={Features} />
      <Route path="/pricing" component={Pricing} />
      <Route path="/about" component={About} />

      {/* Candidate Portal */}
      <Route path="/candidate/dashboard" component={CandidateDashboard} />
      <Route path="/candidate/resume" component={CandidateResume} />
      <Route path="/candidate/interview-select" component={InterviewSelect} />
      <Route path="/candidate/assessment/:id" component={AssessmentPage} />
      <Route path="/candidate/results/:id" component={ResultsPage} />

      {/* Admin Portal */}
      <Route path="/admin/dashboard" component={AdminDashboard} />
      <Route path="/admin/candidates" component={AdminCandidates} />
      <Route path="/admin/jobs" component={AdminJobs} />
      <Route path="/admin/reports" component={AdminReports} />
      <Route path="/admin/monitoring" component={AdminMonitoring} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
