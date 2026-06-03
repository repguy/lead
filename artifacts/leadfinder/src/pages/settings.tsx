import { useGetSettings, useUpdateSettings, getGetSettingsQueryKey, SettingsUpdatePreferredTone } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Save } from "lucide-react";
import { useEffect } from "react";

const settingsSchema = z.object({
  minFollowers: z.coerce.number().min(0),
  maxFollowers: z.coerce.number().min(0),
  defaultCategories: z.string(),
  preferredTone: z.enum(["professional", "friendly", "casual"]),
});

export default function Settings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: settings, isLoading } = useGetSettings({ query: { queryKey: getGetSettingsQueryKey() } });
  const updateSettings = useUpdateSettings();

  const form = useForm<z.infer<typeof settingsSchema>>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      minFollowers: 0,
      maxFollowers: 10000,
      defaultCategories: "Plumbers, Roofers",
      preferredTone: "professional",
    },
  });

  useEffect(() => {
    if (settings) {
      form.reset({
        minFollowers: settings.minFollowers,
        maxFollowers: settings.maxFollowers,
        defaultCategories: settings.defaultCategories.join(", "),
        preferredTone: settings.preferredTone,
      });
    }
  }, [settings, form]);

  const onSubmit = (values: z.infer<typeof settingsSchema>) => {
    updateSettings.mutate({
      data: {
        minFollowers: values.minFollowers,
        maxFollowers: values.maxFollowers,
        defaultCategories: values.defaultCategories.split(",").map(c => c.trim()).filter(Boolean),
        preferredTone: values.preferredTone as SettingsUpdatePreferredTone,
      }
    }, {
      onSuccess: () => {
        toast({ title: "Settings Saved", description: "Your preferences have been updated." });
        queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
      },
      onError: () => {
        toast({ title: "Error", description: "Failed to update settings.", variant: "destructive" });
      }
    });
  };

  if (isLoading) {
    return <div className="p-8 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="p-4 md:p-8 max-w-3xl mx-auto w-full pb-24">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Preferences</h1>
        <p className="text-muted-foreground mt-1">Configure your discovery engine and AI defaults.</p>
      </div>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle>Engine Configuration</CardTitle>
          <CardDescription>These settings control what kinds of businesses are surfaced.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="minFollowers"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Min Followers</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} className="bg-background" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="maxFollowers"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Max Followers</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} className="bg-background" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="defaultCategories"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Default Categories (comma separated)</FormLabel>
                    <FormControl>
                      <Input {...field} className="bg-background" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="preferredTone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Default AI Tone</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-background">
                          <SelectValue placeholder="Select tone" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="professional">Professional</SelectItem>
                        <SelectItem value="friendly">Friendly</SelectItem>
                        <SelectItem value="casual">Casual</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button type="submit" disabled={updateSettings.isPending} className="w-full sm:w-auto">
                {updateSettings.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                Save Changes
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
