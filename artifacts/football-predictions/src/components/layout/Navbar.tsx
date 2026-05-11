import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Trophy, LogOut, Sparkles, Crown, Flame, ChefHat, X } from "lucide-react";
import AuthModal from "@/components/auth/AuthModal";
import RulesModal from "@/components/layout/RulesModal";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function PreSeasonModal({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm mx-auto rounded-2xl border-0 p-0 overflow-hidden" dir="rtl">
        {/* Header */}
        <div className="bg-primary px-6 pt-6 pb-5 text-center relative">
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
            לפני כל עונה תוכלו לנחש את השאלות הגדולות:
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
      </DialogContent>
    </Dialog>
  );
}

export default function Navbar() {
  const { user, token, logout, isLoading } = useAuth();
  const [location] = useLocation();
  const isAdminPage = location.startsWith("/admin");
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [rulesModalOpen, setRulesModalOpen] = useState(false);
  const [preSeasonOpen, setPreSeasonOpen] = useState(false);

  const isLoggedIn = !!(user || (!!token && isLoading));

  return (
    <>
      <header className="sticky top-0 z-50 w-full bg-primary shadow-md border-b border-primary-foreground/10">
        <div className="flex h-14 items-center justify-between px-4 max-w-3xl mx-auto gap-2">

          {/* Right side */}
          {isLoggedIn ? (
            /* "Pre-season" teaser — only when logged in, inside the main bar row */
            <button
              onClick={() => setPreSeasonOpen(true)}
              className="flex items-center gap-1.5 min-w-0 group"
            >
              <Sparkles className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
              <span className="text-white/85 text-xs font-medium group-hover:text-white transition-colors truncate">
                ניחושי טרום עונה
              </span>
              <span className="bg-yellow-400 text-green-950 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full leading-tight shrink-0">
                בקרוב
              </span>
            </button>
          ) : (
            /* Competition title — only when NOT logged in */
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
