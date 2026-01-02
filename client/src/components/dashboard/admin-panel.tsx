import { useState, useEffect } from "react";
import { useAdmin } from "@/hooks/use-admin";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ShinyButton } from "@/components/ui/shiny-button";
import { Key, Database, Copy, Plus } from "lucide-react";
import { motion } from "framer-motion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function AdminPanel() {
  return (
    <Tabs defaultValue="tokens" className="space-y-6">
      <TabsList className="bg-secondary/50 p-1 border border-border">
        <TabsTrigger value="tokens" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
          <Database className="w-4 h-4 mr-2" /> Token Management
        </TabsTrigger>
        <TabsTrigger value="keys" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
          <Key className="w-4 h-4 mr-2" /> Key Generation
        </TabsTrigger>
        <TabsTrigger value="words" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
          <Database className="w-4 h-4 mr-2" /> Words
        </TabsTrigger>
      </TabsList>

      <TabsContent value="tokens">
        <TokenManager />
      </TabsContent>

      <TabsContent value="keys">
        <KeyManager />
      </TabsContent>

      <TabsContent value="words">
        <WordsManager />
      </TabsContent>
    </Tabs>
  );
}

function WordsManager() {
  const [words, setWords] = useState("");
  const { toast } = useToast();

  const fetchWords = async () => {
    const res = await fetch("/api/admin/global-words");
    if (res.ok) {
      const data = await res.json();
      setWords(data.words.join("\n"));
    }
  };

  useEffect(() => { fetchWords(); }, []);

  const handleSave = async () => {
    const res = await fetch("/api/admin/global-words", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ words })
    });
    if (res.ok) {
      toast({ title: "Success", description: "Words updated successfully" });
      fetchWords();
    } else {
      toast({ title: "Error", description: "Failed to update words", variant: "destructive" });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Words</CardTitle>
        <CardDescription>Pasted line-by-line list of vouch/rep phrases</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Textarea 
          value={words} 
          onChange={e => setWords(e.target.value)} 
          placeholder="Trusted&#10;+rep legit&#10;Smooth deal"
          className="min-h-[300px] font-mono"
        />
        <ShinyButton onClick={handleSave} className="w-full">Save Words List</ShinyButton>
      </CardContent>
    </Card>
  );
}

function TokenManager() {
  const { tokens, addToken, isLoadingTokens } = useAdmin();
  const [newToken, setNewToken] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const handleAdd = () => {
    if (!newToken.trim()) return;
    addToken.mutate({ token: newToken }, {
      onSuccess: () => {
        setNewToken("");
        setIsOpen(false);
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-display font-bold">Discord Tokens Stock: {tokens?.length || 0}</h3>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <ShinyButton className="h-9 px-4 text-xs">
              <Plus className="w-3 h-3 mr-2" /> Add Token
            </ShinyButton>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Token</DialogTitle>
              <DialogDescription>
                Paste a valid Discord token below to add it to the rotation pool.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Token String(s) - One per line</Label>
                <Textarea 
                  value={newToken}
                  onChange={(e) => setNewToken(e.target.value)}
                  placeholder="MTA...&#10;MTB..."
                  className="font-mono min-h-[150px]"
                />
              </div>
              <ShinyButton 
                onClick={handleAdd} 
                isLoading={addToken.isPending}
                className="w-full"
              >
                Save Token
              </ShinyButton>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-wrap gap-2">
        {isLoadingTokens ? (
          <div className="h-8 w-32 bg-secondary/30 rounded animate-pulse" />
        ) : (
          <div className="p-3 bg-card border border-border rounded-md font-mono text-sm">
            [TOKEN_POOL_ACTIVE]: {tokens?.length || 0} UNITS
          </div>
        )}
      </div>
    </div>
  );
}

function KeyManager() {
  const { keys, generateKey, isLoadingKeys } = useAdmin();
  const [amount, setAmount] = useState("10");
  const [selectedKey, setSelectedKey] = useState<any>(null);
  const [vouchWords, setVouchWords] = useState("");
  const [repWords, setRepWords] = useState("");
  const { toast } = useToast();

  const handleGenerate = () => {
    const val = parseInt(amount);
    if (isNaN(val) || val < 1) return;
    generateKey.mutate({ tokensAllocated: val });
  };

  const copyKey = (key: string) => {
    navigator.clipboard.writeText(key);
    toast({ title: "Copied", description: "Key copied to clipboard" });
  };

  const updateConfig = async () => {
    if (!selectedKey) return;
    try {
      const res = await fetch(`/api/keys/${selectedKey.id}/config`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vouchWords, repWords }),
      });
      if (res.ok) {
        toast({ title: "Success", description: "Key config updated" });
        setSelectedKey(null);
      }
    } catch (e) {
      toast({ title: "Error", description: "Failed to update config", variant: "destructive" });
    }
  };

  return (
    <div className="grid lg:grid-cols-3 gap-8">
      <Card className="lg:col-span-1 border-primary/20">
        <CardHeader>
          <CardTitle>Generate Access Key</CardTitle>
          <CardDescription>Create new keys for users</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Tokens Allocation</Label>
            <Input 
              type="number" 
              min={1} 
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <ShinyButton 
            onClick={handleGenerate} 
            isLoading={generateKey.isPending}
            className="w-full"
          >
            Generate Key
          </ShinyButton>
        </CardContent>
      </Card>

      <div className="lg:col-span-2 space-y-4">
        <h3 className="text-lg font-display font-bold">Active Keys</h3>
        <div className="bg-card border border-border rounded-lg overflow-hidden">
          <div className="grid grid-cols-4 gap-4 p-4 border-b border-border text-xs font-bold text-muted-foreground uppercase tracking-wider">
            <div className="col-span-1">Key</div>
            <div className="col-span-1">Allocation</div>
            <div className="col-span-1">Status</div>
            <div className="col-span-1 text-right">Action</div>
          </div>
          <div className="divide-y divide-border">
            {isLoadingKeys ? (
              <div className="p-8 text-center text-muted-foreground">Loading...</div>
            ) : keys?.map((key) => (
              <div key={key.id} className="grid grid-cols-4 gap-4 p-4 items-center hover:bg-white/5 transition-colors">
                <div className="font-mono text-primary font-bold">{key.key}</div>
                <div className="text-sm">{key.tokensAllocated} tokens</div>
                <div>
                  <span className={`text-xs px-2 py-1 rounded-full ${key.isUsed ? 'bg-secondary text-muted-foreground' : 'bg-primary/20 text-primary'}`}>
                    {key.isUsed ? 'USED' : 'ACTIVE'}
                  </span>
                </div>
                <div className="text-right flex justify-end gap-2">
                  <Dialog open={selectedKey?.id === key.id} onOpenChange={(open) => !open && setSelectedKey(null)}>
                    <DialogTrigger asChild>
                      <button 
                        onClick={() => {
                          setSelectedKey(key);
                          setVouchWords(key.config?.vouchWords?.join("\n") || "");
                          setRepWords(key.config?.repWords?.join("\n") || "");
                        }}
                        className="p-2 hover:bg-white/10 rounded transition-colors text-muted-foreground hover:text-foreground"
                        title="Configure Words"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Configure Vouch Words</DialogTitle>
                        <DialogDescription>Enter custom words/sentences for this key (one per line)</DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto pr-2">
                        <div className="space-y-2">
                          <Label>Vouch Words (one per line)</Label>
                          <Textarea 
                            value={vouchWords}
                            onChange={(e) => setVouchWords(e.target.value)}
                            placeholder="Trusted&#10;Fast delivery"
                            className="min-h-[120px] font-mono"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>REP Words (one per line)</Label>
                          <Textarea 
                            value={repWords}
                            onChange={(e) => setRepWords(e.target.value)}
                            placeholder="Great seller&#10;Smooth deal"
                            className="min-h-[120px] font-mono"
                          />
                        </div>
                        <ShinyButton onClick={updateConfig} className="w-full">Save Config</ShinyButton>
                      </div>
                    </DialogContent>
                  </Dialog>
                  <button 
                    onClick={() => copyKey(key.key)}
                    className="p-2 hover:bg-white/10 rounded transition-colors text-muted-foreground hover:text-foreground"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
