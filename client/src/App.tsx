import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import DashboardPage from "@/pages/dashboard";
import ComparePage from "@/pages/compare";
import TestCasesPage from "@/pages/test-cases";
import SimulationPage from "@/pages/simulation";
import AnalyticsPage from "@/pages/analytics";
import MigrationPage from "@/pages/migration";
import SettingsPage from "@/pages/settings";
import AppLayout from "@/components/app-layout";

function Router() {
  return (
    <Switch>
      <Route path="/" component={DashboardPage} />
      <Route path="/compare" component={ComparePage} />
      <Route path="/test-cases" component={TestCasesPage} />
      <Route path="/simulation" component={SimulationPage} />
      <Route path="/migration" component={MigrationPage} />
      <Route path="/analytics" component={AnalyticsPage} />
      <Route path="/settings" component={SettingsPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <AppLayout>
          <Router />
        </AppLayout>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
