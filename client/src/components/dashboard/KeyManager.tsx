import { useState } from "react";
import { useKeys, useGenerateKey, useUpdateKeyConfig } from "@/hooks/use-admin";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Key, Copy, Check, Loader2, Zap, Settings, RefreshCw, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { queryClient } from "@/lib/queryClient";

export function KeyManager() {
  const { data: keys, isLoading } = useKeys();
  const { mutate: generateKey, isPending } = useGenerateKey();
  const { mutate: updateKey, isPending: isUpdating } = useUpdateKeyConfig();
  const [amount, setAmount] = useState(10);
  const [lastGeneratedKey, setLastGeneratedKey] = useState<string | null>(null);
  const { toast } = useToast();
  
  // Edit State
  const [editingKey, setEditingKey] = useState<any>(null);
  const [editForm, setEditForm] = useState({
      prefix: "",
      delayMinutes: 0,
      channelId: "",
      targetUserIds: ""
  });

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    generateKey(amount, {
      onSuccess: (data) => {
        setLastGeneratedKey(data.key);
      }
    });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied",
      description: "Key copied to clipboard",
    });
  };

  const handleUpdate = () => {
      if (!editingKey) return;
      updateKey({ 
          id: editingKey.id, 
          ...editForm 
      }, {
          onSuccess: () => {
              setEditingKey(null);
              toast({ title: "Updated", description: "Key config updated successfully" });
          }
      });
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this key?")) return;
    try {
      const res = await fetch(`/api/admin/keys/${id}`, { method: 'DELETE' });
      if (res.ok) {
        queryClient.invalidateQueries({ queryKey: ["/api/admin/keys"] });
        toast({ title: "Deleted", description: "Key deleted successfully" });
      }
    } catch (err) {
      toast({ title: "Error", description: "Failed to delete key", variant: "destructive" });
    }
  };

  const openEdit = (key: any) => {
      setEditingKey(key);
      // Pre-fill form from key config or empty
      setEditForm({
          prefix: key.config?.prefix || "",
          delayMinutes: key.config?.delayMinutes || 0,
          channelId: key.config?.channelId || "",
          targetUserIds: key.config?.targetUserIds?.join(", ") || ""
      });
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border-primary/20 bg-black/20 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Key className="h-5 w-5" />
              Generate Access Key
            </CardTitle>
            <CardDescription>Create new keys for users to run vouch jobs (30 Days Validity)</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleGenerate} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-mono text-muted-foreground">Tokens Allocation</label>
                <div className="flex gap-4">
                  <Input 
                    type="number"
                    min="1"
                    value={amount}
                    onChange={(e) => setAmount(parseInt(e.target.value))}
                    className="font-mono bg-secondary/50"
                  />
                  <Button type="submit" variant="default" disabled={isPending}>
                    {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
                    <span className="ml-2">Generate</span>
                  </Button>
                </div>
              </div>
            </form>

            {lastGeneratedKey && (
              <div className="mt-6 p-4 rounded-lg bg-primary/10 border border-primary/30 animate-in fade-in slide-in-from-top-4">
                <p className="text-xs text-primary mb-1 font-mono uppercase">New Key Generated:</p>
                <div className="flex items-center justify-between">
                  <code className="text-lg font-bold text-primary tracking-widest">{lastGeneratedKey}</code>
                  <Button size="icon" variant="ghost" className="h-8 w-8 text-primary hover:bg-primary/20" onClick={() => copyToClipboard(lastGeneratedKey)}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader>
            <CardTitle>Recent Keys</CardTitle>
            <CardDescription>History of generated access keys</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
               <div className="flex justify-center p-8">
                 <Loader2 className="h-8 w-8 animate-spin text-primary" />
               </div>
            ) : (
              <div className="rounded-md border border-border/50 overflow-hidden max-h-[300px] overflow-y-auto">
                <Table>
                  <TableHeader className="bg-secondary/30 sticky top-0">
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="font-mono text-xs">Key</TableHead>
                      <TableHead className="font-mono text-xs">Tokens</TableHead>
                      <TableHead className="font-mono text-xs">Type</TableHead>
                      <TableHead className="font-mono text-xs">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {keys?.map((key) => (
                      <TableRow key={key.id} className="font-mono text-xs hover:bg-secondary/20">
                        <TableCell className="font-bold">{key.key}</TableCell>
                        <TableCell>{key.tokensAllocated}</TableCell>
                        <TableCell>
                          <span className="text-primary font-bold">Auto Vouch</span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Dialog open={editingKey?.id === key.id} onOpenChange={(open) => !open && setEditingKey(null)}>
                                <DialogTrigger asChild>
                                    <Button size="icon" variant="ghost" className="h-6 w-6 no-default-hover-elevate" onClick={() => openEdit(key)}>
                                        <Settings className="h-4 w-4" />
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Edit Key Configuration</DialogTitle>
                                        <DialogDescription>Update the active job settings for this key</DialogDescription>
                                    </DialogHeader>
                                    <div className="space-y-4 py-4">
                                        <div className="space-y-2">
                                            <Label>Prefix</Label>
                                            <Input value={editForm.prefix} onChange={(e) => setEditForm({...editForm, prefix: e.target.value})} />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Delay (Minutes)</Label>
                                            <Input type="number" value={editForm.delayMinutes} onChange={(e) => setEditForm({...editForm, delayMinutes: parseInt(e.target.value)})} />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Channel ID</Label>
                                            <Input value={editForm.channelId} onChange={(e) => setEditForm({...editForm, channelId: e.target.value})} />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Target User IDs</Label>
                                            <Textarea value={editForm.targetUserIds} onChange={(e) => setEditForm({...editForm, targetUserIds: e.target.value})} placeholder="Comma separated" className="min-h-[100px]" />
                                        </div>
                                        <Button onClick={handleUpdate} className="w-full" disabled={isUpdating}>
                                            {isUpdating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
                                            Update All Config
                                        </Button>
                                    </div>
                                </DialogContent>
                            </Dialog>
                            <Button 
                              size="icon" 
                              variant="ghost" 
                              className="h-6 w-6 text-destructive hover:text-destructive hover:bg-destructive/10 no-default-hover-elevate" 
                              onClick={() => handleDelete(key.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {keys?.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                          No keys generated yet
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
