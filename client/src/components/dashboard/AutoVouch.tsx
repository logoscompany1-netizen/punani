import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { startVouchSchema, api } from "@shared/routes";
import { useStartVouch, useVouchJobs, useClearActivity } from "@/hooks/use-vouch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Rocket, Clock, Hash, Users, KeyRound, Loader2, Play, Trash2 } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";

// Extend schema for form usage if needed, or use directly
const formSchema = startVouchSchema;

export function AutoVouch() {
  const { mutate: startVouch, isPending } = useStartVouch();
  const { mutate: clearActivity, isPending: isClearing } = useClearActivity();
  const { data: jobs, isLoading: isLoadingJobs } = useVouchJobs();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      accessKey: "",
      targetUserIds: "",
      prefix: "+rep",
      delayMinutes: 0,
      channelId: "",
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    startVouch(values, {
      onSuccess: () => {
        form.reset({
            accessKey: "",
            targetUserIds: "",
            prefix: "+rep",
            delayMinutes: 0,
            channelId: "",
        });
      }
    });
  }

  return (
    <div className="grid lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-6">
        <Card className="border-primary/20 bg-black/20 backdrop-blur-sm shadow-[0_0_50px_-12px_rgba(34,197,94,0.1)]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <Rocket className="h-6 w-6 text-primary" />
              Launch Auto Vouch
            </CardTitle>
            <CardDescription>Configure and deploy automated vouch bots</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                
                <div className="p-4 rounded-lg bg-secondary/30 border border-primary/20 space-y-4">
                  <div className="flex items-center gap-2 text-primary font-mono text-sm uppercase tracking-wider mb-2">
                    <KeyRound className="h-4 w-4" /> 
                    Authentication
                  </div>
                  <FormField
                    control={form.control}
                    name="accessKey"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Access Key</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter your generated key..." {...field} className="bg-background/50 border-primary/30 focus:border-primary" />
                        </FormControl>
                        <FormDescription>Required to authorize token usage</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="prefix"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Prefix</FormLabel>
                        <FormControl>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <SelectTrigger className="bg-background/50">
                              <SelectValue placeholder="Select prefix" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="+rep">+rep</SelectItem>
                              <SelectItem value="+vouch">+vouch</SelectItem>
                              <SelectItem value="-rep">-rep</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="delayMinutes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Delay (Minutes)</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Clock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input type="number" min="0" className="pl-9 bg-background/50" {...field} />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="channelId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Channel ID</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Hash className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                          <Input placeholder="293232..." className="pl-9 bg-background/50" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="targetUserIds"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>User IDs to Ping</FormLabel>
                      <FormControl>
                        <div className="relative">
                            <Users className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                            <Textarea 
                              placeholder="123456789, 987654321" 
                              className="pl-9 min-h-[100px] font-mono text-xs bg-background/50" 
                              {...field} 
                            />
                        </div>
                      </FormControl>
                      <FormDescription>Comma separated list of Discord User IDs</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" size="lg" className="w-full font-bold tracking-widest uppercase" disabled={isPending}>
                  {isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> 
                      Initializing...
                    </>
                  ) : (
                    <>
                      <Play className="mr-2 h-4 w-4 fill-current" />
                      Start Auto Vouch
                    </>
                  )}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card className="border-border/50 h-full">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Recent Operations</CardTitle>
            <Button variant="destructive" size="sm" onClick={() => clearActivity()} disabled={isClearing}>
                <Trash2 className="h-4 w-4" />
                Clear
            </Button>
          </CardHeader>
          <CardContent className="px-0">
            {isLoadingJobs ? (
              <div className="flex justify-center p-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : jobs?.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                    <div className="mb-2">No active jobs</div>
                    <div className="text-xs font-mono opacity-50">System Idle</div>
                </div>
            ) : (
              <div className="space-y-4 px-6">
                {jobs?.map((job) => (
                  <div key={job.id} className="rounded-lg border border-border bg-card/50 p-4 transition-all hover:border-primary/50">
                    <div className="flex justify-between items-start mb-2">
                        <span className="font-mono text-xs text-muted-foreground">#{job.id}</span>
                        <Badge variant={
                            job.status === 'completed' ? 'default' : 
                            job.status === 'failed' ? 'destructive' : 
                            'secondary'
                        } className="uppercase text-[10px]">
                            {job.status}
                        </Badge>
                    </div>
                    <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                            <span className="text-muted-foreground text-xs">Prefix:</span>
                            <span className="font-mono text-xs">{job.prefix}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-muted-foreground text-xs">Channel:</span>
                            <span className="font-mono text-xs">{job.channelId.substring(0, 8)}...</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-muted-foreground text-xs">Targets:</span>
                            <span className="font-mono text-xs">{job.targetUserIds.length} users</span>
                        </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
