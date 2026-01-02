import { Link, useLocation } from "wouter";
import { useUser, useLogout } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { LogOut, Terminal, User as UserIcon } from "lucide-react";

export function Navbar() {
  const { data: user } = useUser();
  const { mutate: logout } = useLogout();
  const [location] = useLocation();

  if (!user) return null;

  return (
    <header className="border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
      <div className="container flex h-16 items-center justify-between px-4 sm:px-8">
        <Link href="/" className="flex items-center gap-2 font-mono text-xl font-bold text-primary hover:opacity-80 transition-opacity">
          <Terminal className="h-6 w-6" />
          <span className="hidden sm:inline-block">VOUCH_SYSTEM_V1</span>
        </Link>
        
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-2 text-sm text-muted-foreground font-mono bg-secondary/50 px-3 py-1 rounded-full border border-border/50">
            <UserIcon className="h-4 w-4" />
            <span>{user.username}</span>
            {user.isAdmin && <span className="text-xs text-primary border border-primary/30 px-1.5 rounded ml-2">ADMIN</span>}
          </div>

          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => logout()}
            className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </div>
    </header>
  );
}
