import { Link } from "wouter";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Trophy, Settings, LogOut } from "lucide-react";
import AuthModal from "@/components/auth/AuthModal";
import RulesModal from "@/components/layout/RulesModal";
import { useState } from "react";

export default function Navbar() {
  const { user, logout } = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [rulesModalOpen, setRulesModalOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-primary text-primary-foreground shadow-sm">
      <div className="flex h-14 items-center justify-between px-4 max-w-3xl mx-auto">

        {/* Title — right side in RTL */}
        <div className="flex items-center gap-1.5 min-w-0">
          <Trophy className="w-4 h-4 text-accent shrink-0" />
          <Link href="/" className="font-bold text-sm leading-tight hover:opacity-90 transition-opacity truncate">
            תחרות ניחושי פלייאוף
          </Link>
        </div>

        {/* Actions — left side in RTL */}
        <div className="flex items-center gap-1 shrink-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setRulesModalOpen(true)}
            className="text-primary-foreground/80 hover:text-primary-foreground hover:bg-primary-foreground/10 text-xs px-2 h-8"
          >
            כיצד משחקים?
          </Button>

          {user ? (
            <>
              {user.isAdmin && (
                <Link href="/admin">
                  <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground w-8 h-8" title="ניהול">
                    <Settings className="w-4 h-4" />
                  </Button>
                </Link>
              )}
              <Button variant="ghost" size="icon" onClick={() => logout()} className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground w-8 h-8" title="התנתק">
                <LogOut className="w-4 h-4" />
              </Button>
            </>
          ) : (
            <Button variant="secondary" size="sm" onClick={() => setAuthModalOpen(true)} className="font-semibold text-primary h-8 text-xs px-3">
              התחברות
            </Button>
          )}
        </div>
      </div>

      <AuthModal open={authModalOpen} onOpenChange={setAuthModalOpen} />
      <RulesModal open={rulesModalOpen} onOpenChange={setRulesModalOpen} />
    </header>
  );
}
