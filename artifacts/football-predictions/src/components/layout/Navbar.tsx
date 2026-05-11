import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Trophy, LogOut, Clock } from "lucide-react";
import AuthModal from "@/components/auth/AuthModal";
import RulesModal from "@/components/layout/RulesModal";
import { useState } from "react";

export default function Navbar() {
  const { user, token, logout, isLoading } = useAuth();
  const [location] = useLocation();
  const isAdminPage = location.startsWith("/admin");
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [rulesModalOpen, setRulesModalOpen] = useState(false);

  const isLoggedIn = !!(user || (!!token && isLoading));

  return (
    <header className="sticky top-0 z-50 w-full shadow-lg">
      <div
        className="w-full"
        style={{
          background: "linear-gradient(160deg, #16532b 0%, #1e7a3e 60%, #22903f 100%)",
        }}
      >
        {/* Main row */}
        <div className="flex h-14 items-center justify-between px-4 max-w-3xl mx-auto">

          {/* Title — right side in RTL, only when NOT logged in */}
          {isLoggedIn ? (
            <div />
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <Trophy className="w-5 h-5 text-yellow-400 shrink-0 drop-shadow" />
              <Link
                href="/"
                className="font-extrabold text-sm leading-tight hover:opacity-90 transition-opacity truncate text-white tracking-wide"
              >
                תחרות ניחושי ליגת העל
              </Link>
            </div>
          )}

          {/* Actions — left side in RTL */}
          <div className="flex items-center gap-1 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setRulesModalOpen(true)}
              className="text-white/75 hover:text-white hover:bg-white/10 text-xs px-2 h-8 font-medium"
            >
              איך מתחרים?
            </Button>

            {!isAdminPage && (
              isLoggedIn ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => logout()}
                  className="text-white hover:bg-white/10 hover:text-white h-8 px-2.5 gap-1.5 font-medium"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="text-xs">יציאה</span>
                </Button>
              ) : !isLoading ? (
                <Button
                  size="sm"
                  onClick={() => setAuthModalOpen(true)}
                  className="h-8 text-xs px-3 font-bold bg-yellow-400 hover:bg-yellow-300 text-green-900 border-0 shadow-sm"
                >
                  התחברות
                </Button>
              ) : null
            )}
          </div>
        </div>

        {/* Coming-soon strip */}
        <div className="border-t border-white/10 bg-black/15">
          <div className="flex items-center justify-center gap-2 py-1.5 px-4 max-w-3xl mx-auto">
            <Clock className="w-3 h-3 text-yellow-300 shrink-0 opacity-90" />
            <span className="text-white/80 text-xs font-medium tracking-wide">
              ניחושי טרום עונה —
            </span>
            <span className="bg-yellow-400 text-green-950 text-xs font-extrabold px-2 py-0.5 rounded-full leading-tight shadow-sm">
              בקרוב
            </span>
          </div>
        </div>
      </div>

      <AuthModal open={authModalOpen} onOpenChange={setAuthModalOpen} />
      <RulesModal open={rulesModalOpen} onOpenChange={setRulesModalOpen} />
    </header>
  );
}
