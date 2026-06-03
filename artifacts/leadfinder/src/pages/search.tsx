import { useState } from "react";
import { useCreateSearch, useListSearches, getListSearchesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Search as SearchIcon, MapPin, Briefcase } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const searchSchema = z.object({
  location: z.string().min(2, "Location is required"),
  categories: z.string().min(2, "At least one category is required"),
});

export default function SearchPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: searches, isLoading } = useListSearches();
  
  const createSearch = useCreateSearch();

  const form = useForm<z.infer<typeof searchSchema>>({
    resolver: zodResolver(searchSchema),
    defaultValues: {
      location: "",
      categories: "",
    },
  });

  const onSubmit = (values: z.infer<typeof searchSchema>) => {
    const categoriesArray = values.categories.split(",").map(c => c.trim()).filter(Boolean);
    
    createSearch.mutate({
      data: {
        location: values.location,
        categories: categoriesArray,
      }
    }, {
      onSuccess: () => {
        toast({ title: "Discovery Scan Initiated", description: `Searching for ${categoriesArray.join(", ")} in ${values.location}` });
        form.reset();
        queryClient.invalidateQueries({ queryKey: getListSearchesQueryKey() });
      },
      onError: (err) => {
        toast({ title: "Search Failed", description: "Could not start discovery scan.", variant: "destructive" });
      }
    });
  };

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto w-full pb-24 space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Discovery Engine</h1>
        <p className="text-muted-foreground mt-1">Run targeted scans for high-intent leads.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-1">
          <Card className="bg-card border-border shadow-md">
            <CardHeader>
              <CardTitle>New Scan</CardTitle>
              <CardDescription>Enter parameters to find new businesses.</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="location"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Location</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input placeholder="e.g. Austin, TX" className="pl-9 bg-background" {...field} />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="categories"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Categories (comma separated)</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input placeholder="e.g. Plumbers, Roofers" className="pl-9 bg-background" {...field} />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" className="w-full" disabled={createSearch.isPending}>
                    {createSearch.isPending ? (
                      <><Loader2 className="w-4 h-4 mr-2 border-current animate-spin" /> Scanning...</>
                    ) : (
                      <><SearchIcon className="w-4 h-4 mr-2" /> Launch Discovery</>
                    )}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-2 space-y-4">
          <h2 className="text-xl font-semibold">Recent Scans</h2>
          {isLoading ? (
            <div className="space-y-3">
              {[1,2,3].map(i => <Card key={i} className="h-24 bg-card border-border"><CardContent className="p-4" /></Card>)}
            </div>
          ) : searches?.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-border rounded-xl bg-card/50">
              <SearchIcon className="w-8 h-8 mx-auto text-muted-foreground mb-3 opacity-50" />
              <p className="text-muted-foreground text-sm">No recent scans. Run your first discovery!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {searches?.map(search => (
                <Card key={search.id} className="bg-card border-border overflow-hidden">
                  <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold">{search.location}</span>
                        <Badge variant={search.status === 'completed' ? 'default' : 'secondary'} className="text-[10px] px-1.5 py-0">
                          {search.status}
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground truncate max-w-[300px]">
                        {search.categories.join(", ")}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-2xl font-bold text-primary">{search.leadsFound}</div>
                      <div className="text-xs text-muted-foreground uppercase tracking-wider">Leads Found</div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
