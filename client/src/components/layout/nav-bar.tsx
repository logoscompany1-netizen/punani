import { useAuth } from "@/hooks/use-auth";
import { LogOut, Terminal } from "lucide-react";
import { ShinyButton } from "../ui/shiny-button";
import { GlitchText } from "../ui/glitch-text";

export function NavBar() {
  const { user, logout } = useAuth();

  return (
    <header className="border-b border-border bg-background/50 backdrop-blur-md sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-primary/20 flex items-center justify-center border border-primary/50">
            <Terminal className="w-5 h-5 text-primary" />
          </div>
          <h1 className="text-xl font-display font-bold">
            <GlitchText text="ABACUS AUTOMATION" />
          </h1>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden md:flex flex-col items-end">
            <span className="text-xs text-muted-foreground font-mono">LOGGED IN AS</span>
            <span className="text-sm font-bold text-primary">{user?.username}</span>
          </div>
          <ShinyButton 
            variant="secondary" 
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
            className="px-4"
          >
            <LogOut className="w-4 h-4 md:mr-2 inline-block" />
            <span className="hidden md:inline">Logout</span>
          </ShinyButton>
        </div>
      </div>
    </header>
  );
}
