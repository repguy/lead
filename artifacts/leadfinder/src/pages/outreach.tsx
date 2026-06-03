import { useState } from "react";
import { useListLeads, useGenerateOutreach, useListOutreachHistory, OutreachRequestTone } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/toast";
import { Loader2, Sparkles, Copy, CheckCircle2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Outreach() {
  const [selectedLeadId, setSelectedLeadId] = useState<string>("");
  const [tone, setTone] = useState<OutreachRequestTone>(OutreachRequestTone.professional);
  const [copied, setCopied] = useState<string | null>(null);
  
  const { toast } = useToast();
  
  const { data: leadsData } = useListLeads({ limit: 50, status: "new" }); // Only show leads that need outreach
  const { data: history, isLoading: historyLoading } = useListOutreachHistory({});
  
  const generateOutreach = useGenerateOutreach();

  const handleGenerate = () => {
    if (!selectedLeadId) {
      toast({ title: "Select a lead", variant: "destructive" });
      return;
    }

    generateOutreach.mutate({
      data: {
        leadId: parseInt(selectedLeadId),
        tone: tone
      }
    }, {
      onSuccess: () => {
        toast({ title: "Drafts generated successfully" });
      },
      onError: () => {
        toast({ title: "Failed to generate drafts", variant: "destructive" });
      }
    });
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
    toast({ title: "Copied to clipboard" });
  };

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto w-full pb-24 space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">AI Outreach</h1>
        <p className="text-muted-foreground mt-1">Generate personalized messaging based on lead gaps.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-6">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Generator</CardTitle>
              <CardDescription>Select a target and tone.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Target Lead</label>
                <Select value={selectedLeadId} onValueChange={setSelectedLeadId}>
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue placeholder="Select a lead..." />
                  </SelectTrigger>
                  <SelectContent>
                    {leadsData?.leads.map(lead => (
                      <SelectItem key={lead.id} value={lead.id.toString()}>
                        {lead.businessName} ({lead.leadScore})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Voice & Tone</label>
                <Select value={tone} onValueChange={(v) => setTone(v as OutreachRequestTone)}>
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="professional">Professional</SelectItem>
                    <SelectItem value="friendly">Friendly & Approachable</SelectItem>
                    <SelectItem value="casual">Casual & Direct</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button 
                className="w-full mt-4" 
                onClick={handleGenerate} 
                disabled={!selectedLeadId || generateOutreach.isPending}
              >
                {generateOutreach.isPending ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Analyzing...</>
                ) : (
                  <><Sparkles className="w-4 h-4 mr-2 text-primary" /> Generate Drafts</>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          {generateOutreach.data ? (
            <Card className="bg-card border-border h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-primary" /> 
                  Generated Content
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="email" className="w-full">
                  <TabsList className="w-full grid grid-cols-3 mb-6 bg-muted/50">
                    <TabsTrigger value="email">Email</TabsTrigger>
                    <TabsTrigger value="dm">Social DM</TabsTrigger>
                    <TabsTrigger value="followup">Follow Up</TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="email" className="space-y-4">
                    <div className="relative">
                      <Textarea 
                        readOnly 
                        value={generateOutreach.data.emailDraft} 
                        className="min-h-[300px] font-mono text-sm bg-background/50 border-border/50 resize-none p-4"
                      />
                      <Button 
                        size="icon" 
                        variant="secondary" 
                        className="absolute top-2 right-2 h-8 w-8"
                        onClick={() => handleCopy(generateOutreach.data.emailDraft, 'email')}
                      >
                        {copied === 'email' ? <CheckCircle2 className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4" />}
                      </Button>
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="dm" className="space-y-4">
                    <div className="relative">
                      <Textarea 
                        readOnly 
                        value={generateOutreach.data.shortMessage} 
                        className="min-h-[150px] font-mono text-sm bg-background/50 border-border/50 resize-none p-4"
                      />
                      <Button 
                        size="icon" 
                        variant="secondary" 
                        className="absolute top-2 right-2 h-8 w-8"
                        onClick={() => handleCopy(generateOutreach.data.shortMessage, 'dm')}
                      >
                        {copied === 'dm' ? <CheckCircle2 className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4" />}
                      </Button>
                    </div>
                  </TabsContent>

                  <TabsContent value="followup" className="space-y-4">
                    <div className="relative">
                      <Textarea 
                        readOnly 
                        value={generateOutreach.data.followUpDraft} 
                        className="min-h-[150px] font-mono text-sm bg-background/50 border-border/50 resize-none p-4"
                      />
                      <Button 
                        size="icon" 
                        variant="secondary" 
                        className="absolute top-2 right-2 h-8 w-8"
                        onClick={() => handleCopy(generateOutreach.data.followUpDraft, 'followup')}
                      >
                        {copied === 'followup' ? <CheckCircle2 className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4" />}
                      </Button>
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          ) : (
            <div className="h-full min-h-[400px] border border-dashed border-border rounded-xl flex flex-col items-center justify-center text-muted-foreground p-8 text-center bg-card/20">
              <Sparkles className="w-12 h-12 mb-4 opacity-20" />
              <p className="text-lg font-medium mb-2 text-foreground/70">No drafts yet</p>
              <p className="text-sm max-w-sm">Select a lead and tone from the panel, then hit generate to create personalized outreach messages.</p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-12">
        <h2 className="text-xl font-semibold mb-4">Recent Generations</h2>
        {historyLoading ? (
          <Skeleton className="h-32 w-full rounded-xl" />
        ) : history?.length === 0 ? (
          <p className="text-muted-foreground text-sm">No generation history.</p>
        ) : (
          <div className="space-y-3">
            {history?.map((item) => (
              <Card key={item.id} className="bg-card border-border/50">
                <CardContent className="p-4 flex justify-between items-center">
                  <div>
                    <p className="font-medium">{item.leadName}</p>
                    <p className="text-xs text-muted-foreground">{new Date(item.createdAt).toLocaleDateString()}</p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setSelectedLeadId(item.leadId.toString())}>
                    Load Lead
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
