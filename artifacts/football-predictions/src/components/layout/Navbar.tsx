import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Trophy, LogOut, Sparkles, Crown, Flame, ChefHat, X, ChevronDown } from "lucide-react";
import AuthModal from "@/components/auth/AuthModal";
import RulesModal from "@/components/layout/RulesModal";
import { useState, useEffect } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { DialogPortal, DialogOverlay, DialogTitle } from "@/components/ui/dialog";

function PreSeasonModal({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          dir="rtl"
          className="fixed left-[50%] top-[50%] z-50 w-full max-w-sm translate-x-[-50%] translate-y-[-50%] rounded-2xl overflow-hidden shadow-xl duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
        >
          {/* Plain X — no ring, no circle */}
          <DialogPrimitive.Close className="absolute right-3 top-3 text-white/60 hover:text-white transition-colors focus:outline-none z-10">
            <X className="w-5 h-5" />
            <span className="sr-only">סגור</span>
          </DialogPrimitive.Close>

          {/* Header */}
          <div className="bg-primary px-6 pt-6 pb-5 text-center">
            <div className="flex justify-center mb-3">
              <div className="bg-yellow-400/20 rounded-full p-3">
                <Sparkles className="w-7 h-7 text-yellow-400" />
              </div>
            </div>
            <DialogTitle className="text-white text-xl font-extrabold leading-snug">
              ניחושי טרום עונה
            </DialogTitle>
            <p className="text-white/60 text-sm mt-1 font-medium">— בקרוב —</p>
          </div>

          {/* Body */}
          <div className="bg-white px-5 py-5 space-y-4">
            <p className="text-center text-sm text-gray-600 leading-relaxed">
              תוכלו לנחש את השאלות הבאות:
            </p>

            <div className="space-y-3">
              <div className="flex items-center gap-3 bg-amber-50 rounded-xl p-3.5 border border-amber-100">
                <div className="bg-amber-100 rounded-full p-2 shrink-0">
                  <Crown className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <p className="font-bold text-sm text-gray-800">הקבוצה האלופה</p>
                  <p className="text-xs text-gray-500 mt-0.5">מי תזכה באליפות הליגה?</p>
                </div>
              </div>

              <div className="flex items-center gap-3 bg-red-50 rounded-xl p-3.5 border border-red-100">
                <div className="bg-red-100 rounded-full p-2 shrink-0">
                  <Flame className="w-5 h-5 text-red-500" />
                </div>
                <div>
                  <p className="font-bold text-sm text-gray-800">מלך השערים</p>
                  <p className="text-xs text-gray-500 mt-0.5">מי ישים הכי הרבה גולים?</p>
                </div>
              </div>

              <div className="flex items-center gap-3 bg-blue-50 rounded-xl p-3.5 border border-blue-100">
                <div className="bg-blue-100 rounded-full p-2 shrink-0">
                  <ChefHat className="w-5 h-5 text-blue-500" />
                </div>
                <div>
                  <p className="font-bold text-sm text-gray-800">מלך הבישולים</p>
                  <p className="text-xs text-gray-500 mt-0.5">מי יחלק הכי הרבה בישולים?</p>
                </div>
              </div>
            </div>

            <div className="bg-primary/5 rounded-xl p-3.5 border border-primary/10 text-center">
              <p className="text-sm text-primary font-semibold leading-relaxed">
                הנקודות יתווספו בסוף העונה לטבלת הדירוג שלכם
              </p>
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPortal>
    </DialogPrimitive.Root>
  );
}

export default function Navbar() {
  const { user, token, logout, isLoading } = useAuth();
  const [location] = useLocation();
  const isAdminPage = location.startsWith("/admin");
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [rulesModalOpen, setRulesModalOpen] = useState(false);
  const [preSeasonOpen, setPreSeasonOpen] = useState(false);
  const [isFlashing, setIsFlashing] = useState(false);

  const isLoggedIn = !!(user || (!!token && isLoading));

  // Flash the pre-season button the first time we see this user.
  // Depend on username (primitive string), not the user object reference —
  // React Query may create a new object reference on refetch even when
  // data is identical, which would cancel and skip the flash timer.
  useEffect(() => {
    if (!user?.username) return;

    const seenKey = `preseason_flash_seen_${user.username}`;
    if (localStorage.getItem(seenKey)) return;

    localStorage.setItem(seenKey, "1");
    setIsFlashing(true);
    const t = setTimeout(() => setIsFlashing(false), 10000);
    return () => clearTimeout(t);
  }, [user?.username]);

  return (
    <>
      <header className="sticky top-0 z-50 w-full bg-primary shadow-md border-b border-primary-foreground/10">
        <div className="flex h-14 items-center justify-between px-4 max-w-3xl mx-auto gap-2">

          {/* Right side */}
          {isLoggedIn ? (
            <button
              onClick={() => setPreSeasonOpen(true)}
              className={[
                "flex items-center gap-1.5 min-w-0 group rounded-lg px-2 py-1 -mx-2 active:opacity-70 transition-all",
                "border border-white/20 hover:border-white/40 hover:bg-white/10",
                isFlashing ? "animate-pulse" : "",
              ].join(" ")}
            >
              <Sparkles className="w-3 h-3 text-yellow-400 shrink-0" />
              <span className="text-white/90 text-xs font-medium truncate">
                ניחושי טרום עונה
              </span>
              <span className="bg-yellow-400 text-green-950 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full leading-tight shrink-0">
                בקרוב
              </span>
              <ChevronDown className="w-3 h-3 text-white/50 shrink-0 group-hover:text-white/80 transition-colors" />
            </button>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <Trophy className="w-4 h-4 text-yellow-400 shrink-0" />
              <Link
                href="/"
                className="font-bold text-sm text-white hover:opacity-90 transition-opacity truncate tracking-wide"
              >
                תחרות ניחושי ליגת העל
              </Link>
            </div>
          )}

          {/* Left side — actions */}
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
                  variant="secondary"
                  size="sm"
                  onClick={() => setAuthModalOpen(true)}
                  className="font-semibold text-primary h-8 text-xs px-3"
                >
                  התחברות
                </Button>
              ) : null
            )}
          </div>
        </div>
      </header>

      <AuthModal open={authModalOpen} onOpenChange={setAuthModalOpen} />
      <RulesModal open={rulesModalOpen} onOpenChange={setRulesModalOpen} />
      <PreSeasonModal open={preSeasonOpen} onOpenChange={setPreSeasonOpen} />
    </>
  );
}
