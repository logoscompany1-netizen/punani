import { useState, useEffect } from "react";
import { useVouch } from "@/hooks/use-vouch";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ShinyButton } from "@/components/ui/shiny-button";
import { Button } from "@/components/ui/button";
import { MessageSquare, Clock, Hash, Key } from "lucide-react";
import { motion } from "framer-motion";
import { startVouchSchema } from "@shared/schema";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

// Helper Component for Countdown
function Countdown({ targetDate }: { targetDate: string | Date | null }) {
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    if (!targetDate) {
      setTimeLeft("Active");
      return;
    }
    const interval = setInterval(() => {
      const now = new Date().getTime();
      const distance = new Date(targetDate).getTime() - now;
      
      if (distance < 0) {
        setTimeLeft("EXPIRED");
        clearInterval(interval);
        return;
      }

      const days = Math.floor(distance / (1000 * 60 * 60 * 24));
      const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);

      setTimeLeft(`${days}d ${hours}h ${minutes}m ${seconds}s`);
    }, 1000);

    return () => clearInterval(interval);
  }, [targetDate]);

  return <span className="font-mono text-primary font-bold">{timeLeft}</span>;
}

// Modal for Editing Key Config
function EditKeyModal({ job, onClose }: { job: any, onClose: () => void }) {
  const [formData, setFormData] = useState({
    prefix: job.prefix || "",
    delayMinutes: job.delayMinutes || 0,
    channelId: job.channelId || "",
    targetUserIds: job.targetUserIds.join(", ")
  });

  const handleUpdate = async () => {
    try {
      const res = await fetch(`/api/keys/${job.accessKeyId}/config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        window.location.reload();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="p-6 border-b border-border bg-secondary/30">
          <h3 className="text-xl font-bold text-primary">Edit Key Configuration</h3>
          <p className="text-xs text-muted-foreground mt-1">Updates will apply to all active jobs using this key.</p>
        </div>
        <div className="p-6 space-y-4">
          <div className="space-y-2">
            <Label>Prefix</Label>
            <Input value={formData.prefix} onChange={(e) => setFormData({...formData, prefix: e.target.value})} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Delay (Minutes)</Label>
              <Input type="number" value={formData.delayMinutes} onChange={(e) => setFormData({...formData, delayMinutes: parseInt(e.target.value) || 0})} />
            </div>
            <div className="space-y-2">
              <Label>Channel ID</Label>
              <Input value={formData.channelId} onChange={(e) => setFormData({...formData, channelId: e.target.value})} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Target User IDs</Label>
            <Textarea 
              value={formData.targetUserIds} 
              onChange={(e) => setFormData({...formData, targetUserIds: e.target.value})} 
              placeholder="Comma separated" 
              className="min-h-[120px] font-mono text-xs" 
            />
          </div>
        </div>
        <div className="p-6 pt-0 flex gap-3">
          <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button className="flex-1" onClick={handleUpdate}>Update Config</Button>
        </div>
      </div>
    </div>
  );
}

export function VouchPanel() {
  const { startVouch } = useVouch();
  
  const form = useForm<z.infer<typeof startVouchSchema>>({
    resolver: zodResolver(startVouchSchema),
    defaultValues: {
      accessKey: "",
      targetUserIds: "",
      prefix: "+vouch",
      delayMinutes: 0,
      channelId: "",
    },
  });

  function onSubmit(values: z.infer<typeof startVouchSchema>) {
    startVouch.mutate(values, {
      onSuccess: () => {
        form.reset({
          accessKey: "",
          targetUserIds: "",
          prefix: "+vouch",
          delayMinutes: 0,
          channelId: "",
        });
      }
    });
  }

  return (
    <div className="grid lg:grid-cols-2 gap-8 items-start">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <Card className="border-primary/20 bg-card/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-primary" />
              Auto Vouch System
            </CardTitle>
            <CardDescription>
              Launch automated vouch messages using distributed tokens.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                
                <div className="p-4 rounded-lg bg-primary/5 border border-primary/20 space-y-4">
                  <div className="flex items-center gap-2 text-primary font-bold text-sm uppercase tracking-wider mb-2">
                    <Key className="w-4 h-4" /> 
                    Step 1: Authorization
                  </div>
                  <FormField
                    control={form.control}
                    name="accessKey"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Access Key</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Enter your provided key (e.g. NiTjo)" 
                            className="font-mono"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-muted-foreground font-bold text-sm uppercase tracking-wider">
                    Step 2: Configuration
                  </div>
                  
                  <FormField
                    control={form.control}
                    name="targetUserIds"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Target User IDs (Comma Separated)</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="123456789, 987654321, ..." 
                            className="font-mono min-h-[100px]"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="prefix"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Prefix</FormLabel>
                          <FormControl>
                            <Input placeholder="+vouch" {...field} />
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
                              <Clock className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                              <Input 
                                type="number" 
                                className="pl-9" 
                                min={0}
                                {...field} 
                              />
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
                            <Hash className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                            <Input 
                              placeholder="Channel ID to vouch in" 
                              className="pl-9 font-mono"
                              {...field} 
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <ShinyButton 
                  type="submit" 
                  className="w-full" 
                  isLoading={startVouch.isPending}
                >
                  Initiate Vouch Sequence
                </ShinyButton>
              </form>
            </Form>
          </CardContent>
        </Card>
      </motion.div>

      <VouchHistory />
    </div>
  );
}

function VouchHistory() {
  const { jobs, isLoadingJobs } = useVouch();
  const [editingJob, setEditingJob] = useState<any>(null);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 }}
    >
      <Card className="bg-card/30">
        <CardHeader>
          <CardTitle>Keys</CardTitle>
          <CardDescription>Redeemed keys and task status</CardDescription>
        </CardHeader>
        <CardContent>
          {editingJob && <EditKeyModal job={editingJob} onClose={() => setEditingJob(null)} />}
          {isLoadingJobs ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 w-full bg-secondary/30 rounded animate-pulse" />
              ))}
            </div>
          ) : jobs?.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">
              No redeemed keys found.
            </div>
          ) : (
            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
              {jobs?.slice().reverse().map((job) => (
                <div 
                  key={job.id} 
                  className="p-4 rounded border border-border bg-background/50 flex items-center justify-between group hover:border-primary/30 transition-colors"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`w-2 h-2 rounded-full ${
                        job.status === 'completed' ? 'bg-green-500' :
                        job.status === 'running' ? 'bg-blue-500 animate-pulse' :
                        job.status === 'failed' ? 'bg-red-500' : 'bg-yellow-500'
                      }`} />
                      <span className="font-mono text-sm font-bold uppercase">{job.status}</span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      ID: {job.id} • Key: {job.accessKeyUsed || 'N/A'}
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                        <span>Expires: <Countdown targetDate={(job as any).expiresAt} /></span>
                        <span className="text-primary/70">Tokens: {(job as any).tokensAllocated || 10}</span>
                        <span className="text-primary/70">Type: Auto Vouch</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <div className="text-right">
                      <div className="font-mono text-xs text-muted-foreground">
                        {new Date(job.createdAt!).toLocaleDateString()}
                      </div>
                      <div className="font-mono text-xs font-bold text-primary mt-1">
                        {job.prefix}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {job.status === 'running' ? (
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="h-7 text-[10px] bg-red-500/10 hover:bg-red-500/20 border-red-500/20 text-red-500"
                          onClick={async () => {
                            await fetch(`/api/jobs/${job.id}/status`, {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ status: 'stopped' })
                            });
                            window.location.reload();
                          }}
                        >
                          Stop
                        </Button>
                      ) : (
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="h-7 text-[10px] bg-green-500/20 hover:bg-green-500/40 border-green-500/50 text-green-500 font-bold"
                          onClick={async () => {
                            await fetch(`/api/jobs/${job.id}/status`, {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ status: 'running' })
                            });
                            window.location.reload();
                          }}
                        >
                          Start
                        </Button>
                      )}
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="h-7 text-[10px] opacity-70 hover:opacity-100"
                        onClick={() => setEditingJob(job)}
                      >
                        Edit Key
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
