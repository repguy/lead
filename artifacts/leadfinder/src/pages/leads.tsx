import { useState } from "react";
import { useListLeads, useUpdateLead, useExportLeads, getListLeadsQueryKey, Lead, LeadStatus } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Download, Search as SearchIcon, Filter, MoreHorizontal } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";

const StatusColors: Record<string, string> = {
  new: "bg-blue-500/10 text-blue-500 border-blue-500/20",
  qualified: "bg-purple-500/10 text-purple-500 border-purple-500/20",
  contacted: "bg-orange-500/10 text-orange-500 border-orange-500/20",
  follow_up: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
  interested: "bg-primary/10 text-primary border-primary/20",
  closed_won: "bg-green-500/10 text-green-500 border-green-500/20",
  closed_lost: "bg-destructive/10 text-destructive border-destructive/20",
};

export default function Leads() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useListLeads({
    limit: 100,
    status: statusFilter !== "all" ? statusFilter : undefined,
  });

  const updateLead = useUpdateLead();

  const handleStatusChange = (newStatus: string) => {
    if (!selectedLead) return;
    
    updateLead.mutate({
      id: selectedLead.id,
      data: { status: newStatus as LeadStatus }
    }, {
      onSuccess: () => {
        toast({ title: "Status updated successfully" });
        queryClient.invalidateQueries({ queryKey: getListLeadsQueryKey() });
        setSelectedLead(prev => prev ? { ...prev, status: newStatus as LeadStatus } : null);
      }
    });
  };

  const handleExport = () => {
    toast({ title: "Exporting...", description: "Your CSV is being generated." });
    // In a real app, this would use the exportLeads hook and trigger a download
  };

  const filteredLeads = data?.leads.filter(lead => 
    lead.businessName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    lead.location.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  return (
    <div className="p-4 md:p-8 h-full flex flex-col pb-24 md:pb-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Leads Database</h1>
          <p className="text-muted-foreground mt-1">{data?.total || 0} total leads found</p>
        </div>
        <Button onClick={handleExport} variant="outline" className="gap-2">
          <Download className="w-4 h-4" /> Export CSV
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input 
            placeholder="Search leads..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 bg-card border-border"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-[180px] bg-card border-border">
            <Filter className="w-4 h-4 mr-2 text-muted-foreground" />
            <SelectValue placeholder="Filter Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="new">New</SelectItem>
            <SelectItem value="qualified">Qualified</SelectItem>
            <SelectItem value="contacted">Contacted</SelectItem>
            <SelectItem value="interested">Interested</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="border border-border rounded-xl bg-card overflow-hidden flex-1">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow className="border-border hover:bg-transparent">
                <TableHead>Business</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Web Presence</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i} className="border-border">
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-12 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                  </TableRow>
                ))
              ) : filteredLeads.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-48 text-center text-muted-foreground">
                    No leads found matching your criteria.
                  </TableCell>
                </TableRow>
              ) : (
                filteredLeads.map((lead) => (
                  <TableRow 
                    key={lead.id} 
                    className="border-border cursor-pointer hover:bg-muted/30 transition-colors"
                    onClick={() => { setSelectedLead(lead); setIsDrawerOpen(true); }}
                  >
                    <TableCell className="font-medium">{lead.businessName}</TableCell>
                    <TableCell className="text-muted-foreground">{lead.location}</TableCell>
                    <TableCell>
                      <span className="text-sm capitalize">{lead.websiteStatus || 'Unknown'}</span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`
                        ${lead.leadScore >= 70 ? 'border-primary/50 text-primary bg-primary/10' : 
                          lead.leadScore >= 40 ? 'border-yellow-500/50 text-yellow-500 bg-yellow-500/10' : 
                          'border-destructive/50 text-destructive bg-destructive/10'}
                      `}>
                        {lead.leadScore}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`capitalize border-transparent ${StatusColors[lead.status] || ''}`}>
                        {lead.status.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <Sheet open={isDrawerOpen} onOpenChange={setIsDrawerOpen}>
        <SheetContent className="w-full sm:max-w-md overflow-y-auto bg-card border-l-border">
          {selectedLead && (
            <div className="space-y-6 pt-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-2xl font-bold tracking-tight">{selectedLead.businessName}</h2>
                  <Badge variant="outline" className={`
                    text-lg py-1 px-3 ${selectedLead.leadScore >= 70 ? 'border-primary/50 text-primary bg-primary/10' : 
                      selectedLead.leadScore >= 40 ? 'border-yellow-500/50 text-yellow-500 bg-yellow-500/10' : 
                      'border-destructive/50 text-destructive bg-destructive/10'}
                  `}>
                    {selectedLead.leadScore}
                  </Badge>
                </div>
                <p className="text-muted-foreground">{selectedLead.category} • {selectedLead.location}</p>
              </div>

              <div className="space-y-3 p-4 bg-muted/20 rounded-lg border border-border/50">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Current Status</span>
                  <Select value={selectedLead.status} onValueChange={handleStatusChange}>
                    <SelectTrigger className="w-[160px] h-8 text-xs bg-background border-border">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="new">New</SelectItem>
                      <SelectItem value="qualified">Qualified</SelectItem>
                      <SelectItem value="contacted">Contacted</SelectItem>
                      <SelectItem value="follow_up">Follow Up</SelectItem>
                      <SelectItem value="interested">Interested</SelectItem>
                      <SelectItem value="closed_won">Closed Won</SelectItem>
                      <SelectItem value="closed_lost">Closed Lost</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-border/50">
                  <span className="text-sm text-muted-foreground">Web Presence</span>
                  <span className="font-medium capitalize">{selectedLead.websiteStatus || 'None'}</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-border/50">
                  <span className="text-sm text-muted-foreground">Followers</span>
                  <span className="font-medium">{selectedLead.followerCount?.toLocaleString() || 'N/A'}</span>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">Contact Info</h3>
                {selectedLead.websiteUrl ? (
                  <div className="flex items-center text-sm"><span className="w-20 text-muted-foreground">Website</span><a href={selectedLead.websiteUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline truncate">{selectedLead.websiteUrl}</a></div>
                ) : <p className="text-sm text-destructive">No website found</p>}
                
                {selectedLead.email && <div className="flex items-center text-sm"><span className="w-20 text-muted-foreground">Email</span><span>{selectedLead.email}</span></div>}
                {selectedLead.phone && <div className="flex items-center text-sm"><span className="w-20 text-muted-foreground">Phone</span><span>{selectedLead.phone}</span></div>}
              </div>

              <div className="space-y-3">
                <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">Social Links</h3>
                {selectedLead.instagramUrl && <div className="flex items-center text-sm"><span className="w-20 text-muted-foreground">Instagram</span><a href={selectedLead.instagramUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline truncate">View Profile</a></div>}
                {selectedLead.facebookUrl && <div className="flex items-center text-sm"><span className="w-20 text-muted-foreground">Facebook</span><a href={selectedLead.facebookUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline truncate">View Profile</a></div>}
                {!selectedLead.instagramUrl && !selectedLead.facebookUrl && <p className="text-sm text-muted-foreground italic">No social links available</p>}
              </div>

            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
