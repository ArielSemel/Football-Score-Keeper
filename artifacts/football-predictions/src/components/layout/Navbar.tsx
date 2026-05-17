import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { Trophy, LogOut, Sparkles, Crown, Flame, ChefHat, X, HelpCircle, TrendingDown, Swords, Bot, UserX, Sun, Moon } from "lucide-react";
import AuthModal from "@/components/auth/AuthModal";
import RulesModal from "@/components/layout/RulesModal";
import { useState, useEffect } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { DialogPortal, DialogOverlay, DialogTitle } from "@/components/ui/dialog";
import { useTheme } from "@/lib/theme";

function PreSeasonModal({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          dir="rtl"
          className="fixed left-[50%] top-[50%] z-50 w-full max-w-sm translate-x-[-50%] translate-y-[-50%] rounded-2xl overflow-hidden shadow-xl duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
        >
          <DialogPrimitive.Close className="absolute right-3 top-3 text-white/60 hover:text-white transition-colors focus:outline-none z-10">
            <X className="w-5 h-5" />
            <span className="sr-only">סגור</span>
          </DialogPrimitive.Close>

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

              <div className="flex items-center gap-3 bg-gray-50 rounded-xl p-3.5 border border-gray-200">
                <div className="bg-gray-200 rounded-full p-2 shrink-0">
                  <TrendingDown className="w-5 h-5 text-gray-500" />
                </div>
                <div>
                  <p className="font-bold text-sm text-gray-800">יורדות ליגה</p>
                  <p className="text-xs text-gray-500 mt-0.5">מי הקבוצות שירדו ליגה?</p>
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

function HeadToHeadModal({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          dir="rtl"
          className="fixed left-[50%] top-[50%] z-50 w-full max-w-sm translate-x-[-50%] translate-y-[-50%] rounded-2xl overflow-hidden shadow-xl duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 max-h-[85vh] flex flex-col"
        >
          <DialogPrimitive.Close className="absolute right-3 top-3 text-white/60 hover:text-white transition-colors focus:outline-none z-10">
            <X className="w-5 h-5" />
            <span className="sr-only">סגור</span>
          </DialogPrimitive.Close>

          {/* Header */}
          <div className="bg-primary px-6 pt-6 pb-5 text-center shrink-0">
            <div className="flex justify-center mb-3">
              <div className="bg-white/10 rounded-full p-3">
                <Swords className="w-7 h-7 text-white" />
              </div>
            </div>
            <DialogTitle className="text-white text-xl font-extrabold leading-snug">
              ראש בראש
            </DialogTitle>
            <p className="text-white/60 text-sm mt-1 font-medium">— בקרוב —</p>
          </div>

          {/* Body */}
          <div className="bg-white px-5 py-5 space-y-4 overflow-y-auto">

            {/* Intro */}
            <p className="text-sm text-gray-600 leading-relaxed text-center">
              בכל מחזור חדש שנפתח, כל משתתף <span className="font-semibold text-gray-800">יוגרל רנדומלית</span> נגד משתתף אחר.
              המטרה — לצבור יותר נקודות מהיריב שלך באותו מחזור.
            </p>

            {/* Scoring */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">ניקוד ראש בראש</p>

              <div className="flex items-center gap-3 bg-green-50 rounded-xl p-3.5 border border-green-200">
                <div className="bg-green-500 rounded-full w-9 h-9 flex items-center justify-center shrink-0">
                  <span className="text-white font-black text-base">2</span>
                </div>
                <div>
                  <p className="font-bold text-sm text-gray-800">ניצחון — יותר נקודות מהיריב</p>
                  <p className="text-xs text-gray-500 mt-0.5">מקבל 2 נקודות ראש בראש</p>
                </div>
              </div>

              <div className="flex items-center gap-3 bg-amber-50 rounded-xl p-3.5 border border-amber-200">
                <div className="bg-amber-400 rounded-full w-9 h-9 flex items-center justify-center shrink-0">
                  <span className="text-white font-black text-base">1</span>
                </div>
                <div>
                  <p className="font-bold text-sm text-gray-800">שיוויון — אותן נקודות</p>
                  <p className="text-xs text-gray-500 mt-0.5">כל משתתף מקבל נקודה אחת</p>
                </div>
              </div>

              <div className="flex items-center gap-3 bg-red-50 rounded-xl p-3.5 border border-red-100">
                <div className="bg-red-400 rounded-full w-9 h-9 flex items-center justify-center shrink-0">
                  <span className="text-white font-black text-base">0</span>
                </div>
                <div>
                  <p className="font-bold text-sm text-gray-800">הפסד — פחות נקודות מהיריב</p>
                  <p className="text-xs text-gray-500 mt-0.5">לא מקבל נקודות</p>
                </div>
              </div>
            </div>

            {/* Tie note */}
            <div className="bg-gray-50 rounded-xl p-3.5 border border-gray-200 flex gap-2.5 items-start">
              <span className="text-base shrink-0 mt-0.5">⚖️</span>
              <p className="text-xs text-gray-600 leading-relaxed">
                במצב שיוויון — <span className="font-semibold text-gray-800">אין עדיפות</span> לכמות הניחושים המדויקים או הכיוון הנכון. כל משתתף מקבל נקודה אחת.
              </p>
            </div>

            {/* Special cases */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">מקרים מיוחדים</p>

              <div className="flex items-start gap-3 bg-slate-50 rounded-xl p-3.5 border border-slate-200">
                <div className="bg-slate-200 rounded-full p-1.5 shrink-0 mt-0.5">
                  <UserX className="w-4 h-4 text-slate-500" />
                </div>
                <div>
                  <p className="font-semibold text-sm text-gray-800">לא שלחת ניחושים?</p>
                  <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                    משתתף שלא שלח אף ניחוש במחזור לא ישתתף בקרב הראש בראש, והמשתתף שהיה אמור להתחרות נגדו יוגרל מחדש נגד מישהו אחר.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-slate-50 rounded-xl p-3.5 border border-slate-200">
                <div className="bg-slate-200 rounded-full p-1.5 shrink-0 mt-0.5">
                  <Bot className="w-4 h-4 text-slate-500" />
                </div>
                <div>
                  <p className="font-semibold text-sm text-gray-800">תחרות מול בוט</p>
                  <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                    במקרים חריגים ונדירים בלבד — כאשר המערכת לא מוצאת יריב — משתתף יתחרה מול בוט. הבוט מנחש ניחושים רנדומליים בין 0 ל-3 לכל קבוצה בכל המשחקים.
                  </p>
                </div>
              </div>
            </div>

            {/* Points go to leaderboard */}
            <div className="bg-primary/5 rounded-xl p-3.5 border border-primary/10 text-center">
              <p className="text-sm text-primary font-semibold leading-relaxed">
                נקודות הראש בראש מתווספות לטבלת הדירוג הכללית שלכם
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
  const { theme, toggleTheme } = useTheme();
  const [location] = useLocation();
  const isAdminPage = location.startsWith("/admin");
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [rulesModalOpen, setRulesModalOpen] = useState(false);
  const [preSeasonOpen, setPreSeasonOpen] = useState(false);
  const [headToHeadOpen, setHeadToHeadOpen] = useState(false);
  const [isFlashing, setIsFlashing] = useState(false);

  const isLoggedIn = !!(user || (!!token && isLoading));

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
      <header
        className="sticky top-0 z-50 w-full shadow-lg"
        style={{ background: "#0d2318", borderBottom: "2px solid rgba(250,204,21,0.25)" }}
      >
        <div className="flex h-13 items-center justify-between px-4 max-w-3xl mx-auto gap-2" style={{ height: "52px" }}>

          {/* RIGHT — pre-season + head-to-head (logged in) or title (logged out) */}
          {isLoggedIn ? (
            <div className="flex items-center gap-1 min-w-0">
              <button
                onClick={() => setPreSeasonOpen(true)}
                className={[
                  "flex items-center gap-1.5 min-w-0 px-1 py-1",
                  "text-white/80 hover:text-white active:opacity-60 transition-all",
                  isFlashing ? "animate-pulse" : "",
                ].join(" ")}
              >
                <Sparkles className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
                <span className="text-[11px] font-medium truncate">ניחושי טרום עונה</span>
                <span className="bg-yellow-400/20 text-yellow-300 text-[9px] font-bold px-1.5 py-0.5 rounded-md leading-tight shrink-0">
                  בקרוב
                </span>
              </button>

              <div className="w-px h-4 bg-white/15 mx-0.5 shrink-0" />

              <button
                onClick={() => setHeadToHeadOpen(true)}
                className="flex items-center gap-1 px-1.5 py-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 active:opacity-60 transition-all"
              >
                <Swords className="w-3.5 h-3.5 shrink-0" />
                <span className="text-[11px] font-medium">ראש בראש</span>
                <span className="bg-yellow-400/20 text-yellow-300 text-[8px] font-bold px-1 py-0.5 rounded-md leading-tight shrink-0">בקרוב</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <Trophy className="w-4 h-4 text-yellow-400 shrink-0" />
              <Link
                href="/"
                className="font-bold text-[13px] text-white hover:opacity-85 transition-opacity truncate tracking-wide"
              >
                תחרות ניחושי ליגת העל
              </Link>
            </div>
          )}

          {/* LEFT — rules + theme toggle + logout/login */}
          <div className="flex items-center gap-0.5 shrink-0">
            {/* Rules */}
            <button
              onClick={() => setRulesModalOpen(true)}
              className={`flex items-center justify-center w-8 h-8 rounded-lg hover:bg-white/10 active:opacity-60 transition-all ${isLoggedIn ? "text-white/70 hover:text-white" : "text-white/50 hover:text-white"}`}
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="flex items-center justify-center w-8 h-8 rounded-lg text-white/70 hover:text-white hover:bg-white/10 active:opacity-60 transition-all"
              title={theme === "dark" ? "עבור למצב יום" : "עבור למצב לילה"}
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {!isAdminPage && (
              isLoggedIn ? (
                <button
                  onClick={() => logout()}
                  className="flex items-center justify-center w-8 h-8 rounded-lg text-white/70 hover:text-white hover:bg-white/10 active:opacity-60 transition-all"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              ) : !isLoading ? (
                <button
                  onClick={() => setAuthModalOpen(true)}
                  className="ms-1 px-3 py-1.5 rounded-lg bg-white text-xs font-bold text-green-900 hover:bg-white/90 active:opacity-70 transition-all shadow-sm"
                >
                  התחברות
                </button>
              ) : null
            )}
          </div>
        </div>
      </header>

      <AuthModal open={authModalOpen} onOpenChange={setAuthModalOpen} />
      <RulesModal open={rulesModalOpen} onOpenChange={setRulesModalOpen} />
      <PreSeasonModal open={preSeasonOpen} onOpenChange={setPreSeasonOpen} />
      <HeadToHeadModal open={headToHeadOpen} onOpenChange={setHeadToHeadOpen} />
    </>
  );
}
