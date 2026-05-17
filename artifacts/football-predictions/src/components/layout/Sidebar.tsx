import { motion, AnimatePresence } from "framer-motion";
import { HelpCircle, BarChart2, Trophy, History, Swords, Sparkles, LogOut, X } from "lucide-react";
import { useAuth } from "@/lib/auth";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  onRules: () => void;
  onPreSeason: () => void;
  onHeadToHead: () => void;
}

export default function Sidebar({ open, onClose, onRules, onPreSeason, onHeadToHead }: SidebarProps) {
  const { logout } = useAuth();

  const scrollTo = (id: string) => {
    onClose();
    setTimeout(() => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 320);
  };

  const handleAction = (action: () => void) => {
    onClose();
    setTimeout(action, 320);
  };

  const handleLogout = () => {
    onClose();
    setTimeout(() => logout(), 100);
  };

  const itemBase =
    "w-full flex items-center gap-3 px-5 py-3.5 text-right text-sm font-medium text-gray-700 hover:bg-gray-50 active:bg-gray-100 transition-colors";
  const comingSoonBadge = (
    <span className="ms-auto text-[10px] font-bold px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-700 border border-yellow-200 leading-tight">
      בקרוב
    </span>
  );

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/40 z-40"
            onClick={onClose}
          />

          <motion.div
            key="panel"
            dir="rtl"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
            className="fixed top-0 right-0 h-full w-72 bg-white z-50 shadow-2xl flex flex-col"
          >
            <div
              className="px-5 py-4 flex items-center justify-between shrink-0"
              style={{ background: "#0d2318", borderBottom: "2px solid rgba(250,204,21,0.25)" }}
            >
              <span className="text-white font-bold text-base tracking-wide">תפריט</span>
              <button
                onClick={onClose}
                className="text-white/60 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
              <div className="py-1">
                <button onClick={() => handleAction(onRules)} className={itemBase}>
                  <HelpCircle className="w-5 h-5 text-gray-400 shrink-0" />
                  <span>איך מתחרים</span>
                </button>

                <button onClick={() => scrollTo("personal-stats-section")} className={itemBase}>
                  <BarChart2 className="w-5 h-5 text-gray-400 shrink-0" />
                  <span>הסטטיסטיקה שלי</span>
                </button>

                <button onClick={() => scrollTo("league-standings-section")} className={itemBase}>
                  <Trophy className="w-5 h-5 text-gray-400 shrink-0" />
                  <span>טבלת ליגת העל</span>
                </button>

                <button onClick={() => scrollTo("previous-round-section")} className={itemBase}>
                  <History className="w-5 h-5 text-gray-400 shrink-0" />
                  <span>מחזורים קודמים</span>
                </button>
              </div>

              <div className="py-1">
                <button onClick={() => handleAction(onHeadToHead)} className={itemBase}>
                  <Swords className="w-5 h-5 text-gray-400 shrink-0" />
                  <span>ראש בראש</span>
                  {comingSoonBadge}
                </button>

                <button onClick={() => handleAction(onPreSeason)} className={itemBase}>
                  <Sparkles className="w-5 h-5 text-gray-400 shrink-0" />
                  <span>ניחושי טרום עונה</span>
                  {comingSoonBadge}
                </button>
              </div>

              <div className="py-1">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-5 py-3.5 text-right text-sm font-medium text-red-600 hover:bg-red-50 active:bg-red-100 transition-colors"
                >
                  <LogOut className="w-5 h-5 shrink-0" />
                  <span>יציאה מהמשתמש</span>
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
