import { Link } from "wouter";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Trophy, Settings, LogOut } from "lucide-react";
import AuthModal from "@/components/auth/AuthModal";
import { useState } from "react";

export default function Navbar() {
  const { user, logout } = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-primary text-primary-foreground shadow-sm">
      <div className="flex h-14 items-center justify-between px-4 max-w-3xl mx-auto">
        <div className="flex items-center gap-2">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg hover:opacity-90 transition-opacity">
            <Trophy className="w-5 h-5 text-accent" />
            <span>תחרות ניחושים - פלייאוף ליגת העל</span>
          </Link>
        </div>

        <div className="flex items-center gap-4">
          {user ? (
            <>
              <span className="text-sm font-medium hidden sm:inline-block">
                שלום, {user.username}
              </span>
              {user.isAdmin && (
                <Link href="/admin">
                  <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground" title="ניהול">
                    <Settings className="w-5 h-5" />
                  </Button>
                </Link>
              )}
              <Button variant="ghost" size="icon" onClick={() => logout()} className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground" title="התנתק">
                <LogOut className="w-5 h-5" />
              </Button>
            </>
          ) : (
            <Button variant="secondary" size="sm" onClick={() => setAuthModalOpen(true)} className="font-semibold text-primary">
              התחברות
            </Button>
          )}
        </div>
      </div>
      <AuthModal open={authModalOpen} onOpenChange={setAuthModalOpen} />
    </header>
  );
}
