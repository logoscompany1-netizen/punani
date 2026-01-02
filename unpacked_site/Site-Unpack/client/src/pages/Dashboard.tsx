import { useAuth } from "@/hooks/use-auth";
import { NavBar } from "@/components/layout/nav-bar";
import { VouchPanel } from "@/components/dashboard/vouch-panel";
import { AdminPanel } from "@/components/dashboard/admin-panel";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";

export default function Dashboard() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-primary animate-spin" />
      </div>
    );
  }

  if (!user) {
    setLocation("/login");
    return null;
  }

  return (
    <div className="min-h-screen bg-background matrix-bg text-foreground">
      <NavBar />
      
      <main className="container mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="space-y-8"
        >
          {user.isAdmin ? (
            <div className="space-y-8">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <h2 className="text-2xl font-display font-bold glow-text">Admin Command Center</h2>
              </div>
              <AdminPanel />
            </div>
          ) : null}

          <div className="space-y-8">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <h2 className="text-2xl font-display font-bold glow-text">User Operations</h2>
            </div>
            <VouchPanel />
          </div>
        </motion.div>
      </main>
    </div>
  );
}
