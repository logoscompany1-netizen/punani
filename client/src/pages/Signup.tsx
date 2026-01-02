import { useAuth } from "@/hooks/use-auth";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { ShinyButton } from "@/components/ui/shiny-button";
import { ShieldAlert, Copy, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export default function Signup() {
  const { signup } = useAuth();
  const { toast } = useToast();
  const [credentials, setCredentials] = useState<{username: string, password: string} | null>(null);

  const handleGenerate = () => {
    signup.mutate(undefined, {
      onSuccess: (data) => {
        setCredentials(data);
      }
    });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied", description: "Credential copied to clipboard" });
  };

  return (
    <div className="min-h-screen bg-background matrix-bg flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-md"
      >
        <Card className="border-primary/20 bg-card/90 backdrop-blur-xl shadow-2xl shadow-primary/10">
          <CardHeader className="text-center pb-2">
            <div className="mx-auto w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-4 border border-primary/30">
              <ShieldAlert className="w-6 h-6 text-primary" />
            </div>
            <CardTitle className="text-2xl font-display font-bold">Generate Access</CardTitle>
            <CardDescription>Create secure, randomized credentials</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <AnimatePresence mode="wait">
              {!credentials ? (
                <motion.div
                  key="generate"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-4"
                >
                  <p className="text-sm text-muted-foreground text-center">
                    This system uses automated credential generation for enhanced security. 
                    Click below to generate your unique login pair.
                  </p>
                  <ShinyButton 
                    onClick={handleGenerate} 
                    isLoading={signup.isPending}
                    className="w-full"
                  >
                    Generate Identity
                  </ShinyButton>
                </motion.div>
              ) : (
                <motion.div
                  key="result"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-4"
                >
                  <div className="bg-destructive/10 border border-destructive/50 rounded p-3 flex items-start gap-3">
                    <ShieldAlert className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                    <div className="text-xs text-destructive-foreground">
                      <strong>WARNING:</strong> These credentials cannot be recovered. Save them immediately.
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-muted-foreground uppercase">Username</label>
                      <div className="flex gap-2">
                        <code className="flex-1 bg-black/50 p-2 rounded border border-border font-mono text-primary block">
                          {credentials.username}
                        </code>
                        <button 
                          onClick={() => copyToClipboard(credentials.username)}
                          className="p-2 hover:bg-secondary rounded border border-border transition-colors"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-muted-foreground uppercase">Password</label>
                      <div className="flex gap-2">
                        <code className="flex-1 bg-black/50 p-2 rounded border border-border font-mono text-primary block">
                          {credentials.password}
                        </code>
                        <button 
                          onClick={() => copyToClipboard(credentials.password)}
                          className="p-2 hover:bg-secondary rounded border border-border transition-colors"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-border">
                    <div className="flex items-center gap-2 text-green-500 justify-center mb-4">
                      <CheckCircle2 className="w-5 h-5" />
                      <span className="font-bold">Account Created</span>
                    </div>
                    <Link href="/login">
                      <ShinyButton className="w-full" variant="secondary">
                        Proceed to Login
                      </ShinyButton>
                    </Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
          {!credentials && (
            <CardFooter className="flex justify-center border-t border-border pt-4">
              <span className="text-sm text-muted-foreground">
                Already have access?{" "}
                <Link href="/login" className="text-primary hover:underline font-bold">
                  Login Here
                </Link>
              </span>
            </CardFooter>
          )}
        </Card>
      </motion.div>
    </div>
  );
}
