import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowRight, Target, Zap, Shield } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-primary/30">
      <header className="absolute top-0 w-full p-6 flex justify-between items-center z-10">
        <div className="flex items-center gap-2">
          <img src={`${import.meta.env.BASE_URL.replace(/\/$/, "")}/logo.svg`} alt="LeadFinder" className="w-8 h-8" />
          <span className="font-bold tracking-tight text-xl">LeadFinder AI</span>
        </div>
        <div className="flex gap-4">
          <Link href="/sign-in">
            <Button variant="ghost" className="text-muted-foreground hover:text-foreground">Sign In</Button>
          </Link>
        </div>
      </header>

      <main className="relative flex flex-col items-center justify-center min-h-[100dvh] px-4 overflow-hidden">
        {/* Background gradient effects */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-500/5 rounded-full blur-[100px] pointer-events-none" />
        
        <div className="max-w-3xl mx-auto text-center z-10 pt-20">
          <div className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-sm font-medium text-primary mb-8 backdrop-blur-sm">
            <span className="flex w-2 h-2 rounded-full bg-primary mr-2 animate-pulse" />
            High-Signal B2B Prospecting
          </div>
          
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-foreground mb-6 leading-tight">
            Find businesses that <span className="text-primary">need your help</span>.
          </h1>
          
          <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
            The mission-critical command center for solo digital agencies. Surface leads with weak web presence, score opportunities, and generate hyper-personalized outreach.
          </p>
          
          <Link href="/sign-up">
            <Button size="lg" className="h-14 px-8 text-lg font-medium shadow-[0_0_20px_rgba(0,255,102,0.3)] hover:shadow-[0_0_30px_rgba(0,255,102,0.5)] transition-all">
              Start Prospecting <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-24 w-full max-w-5xl z-10">
          <div className="bg-card/50 border border-border p-6 rounded-2xl backdrop-blur-md">
            <Target className="w-10 h-10 text-primary mb-4" />
            <h3 className="text-lg font-semibold mb-2">Precision Discovery</h3>
            <p className="text-muted-foreground text-sm leading-relaxed">Search by location and category to find businesses with missing or poor websites.</p>
          </div>
          <div className="bg-card/50 border border-border p-6 rounded-2xl backdrop-blur-md">
            <Zap className="w-10 h-10 text-primary mb-4" />
            <h3 className="text-lg font-semibold mb-2">Automated Scoring</h3>
            <p className="text-muted-foreground text-sm leading-relaxed">Instantly know which leads are worth your time based on our intelligent 0-100 scoring engine.</p>
          </div>
          <div className="bg-card/50 border border-border p-6 rounded-2xl backdrop-blur-md">
            <Shield className="w-10 h-10 text-primary mb-4" />
            <h3 className="text-lg font-semibold mb-2">AI Outreach</h3>
            <p className="text-muted-foreground text-sm leading-relaxed">Generate personalized, high-converting messages tailored to the business's specific gaps.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
