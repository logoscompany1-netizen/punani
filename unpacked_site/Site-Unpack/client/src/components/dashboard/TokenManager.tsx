import { useState } from "react";
import { useTokens, useAddToken } from "@/hooks/use-admin";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Shield, Loader2 } from "lucide-react";
import { format } from "date-fns";

export function TokenManager() {
  const { data: tokens, isLoading } = useTokens();
  const { mutate: addToken, isPending } = useAddToken();
  const [newToken, setNewToken] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newToken.trim()) return;
    addToken(newToken, {
      onSuccess: () => setNewToken("")
    });
  };

  return (
    <div className="space-y-6">
      <Card className="border-primary/20 bg-black/20 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Token Injection
          </CardTitle>
          <CardDescription>Add new Discord tokens to the pool</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="flex gap-4">
            <Input 
              placeholder="MTA1..." 
              value={newToken}
              onChange={(e) => setNewToken(e.target.value)}
              className="font-mono text-xs md:text-sm bg-secondary/50"
            />
            <Button type="submit" variant="cyber" disabled={isPending}>
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              <span className="ml-2 hidden sm:inline">Inject</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardHeader>
          <CardTitle>Active Tokens</CardTitle>
          <CardDescription>
            {tokens?.length || 0} tokens currently in rotation
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center p-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : tokens?.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground font-mono text-sm">
              [SYSTEM_EMPTY]: No tokens found in database.
            </div>
          ) : (
            <div className="rounded-md border border-border/50 overflow-hidden">
              <Table>
                <TableHeader className="bg-secondary/30">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="font-mono text-xs w-[100px]">ID</TableHead>
                    <TableHead className="font-mono text-xs">Token Hash</TableHead>
                    <TableHead className="font-mono text-xs w-[100px]">Status</TableHead>
                    <TableHead className="font-mono text-xs text-right">Added</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tokens?.map((token) => (
                    <TableRow key={token.id} className="font-mono text-xs hover:bg-secondary/20">
                      <TableCell className="text-muted-foreground">#{token.id}</TableCell>
                      <TableCell className="truncate max-w-[200px] opacity-70">
                        {token.token.substring(0, 20)}...
                      </TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] uppercase font-bold ${
                          token.status === 'valid' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'
                        }`}>
                          {token.status}
                        </span>
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {token.addedAt && format(new Date(token.addedAt), "MMM d, HH:mm")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
