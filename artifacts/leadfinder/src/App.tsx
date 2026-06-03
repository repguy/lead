import { useEffect } from "react";
import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import Dashboard from "./pages/dashboard";
import Leads from "./pages/leads";
import Search from "./pages/search";
import Outreach from "./pages/outreach";
import Settings from "./pages/settings";
import Layout from "./components/layout";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function App() {
  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={basePath}>
          <Switch>
            <Route path="/">
              <Redirect to="/dashboard" />
            </Route>
            <Route path="/dashboard">
              <Layout><Dashboard /></Layout>
            </Route>
            <Route path="/leads">
              <Layout><Leads /></Layout>
            </Route>
            <Route path="/search">
              <Layout><Search /></Layout>
            </Route>
            <Route path="/outreach">
              <Layout><Outreach /></Layout>
            </Route>
            <Route path="/settings">
              <Layout><Settings /></Layout>
            </Route>
            <Route>
              <div className="flex items-center justify-center min-h-screen bg-background text-foreground">
                <h1 className="text-xl font-mono text-muted-foreground">404 | NOT FOUND</h1>
              </div>
            </Route>
          </Switch>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
