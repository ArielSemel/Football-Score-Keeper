import { useState, useEffect } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { DialogPortal, DialogOverlay, DialogTitle } from "@/components/ui/dialog";
import { Bell, X, Check, Smartphone } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

type NotifSettings = {
  matchReminderMinutes: number[];
  onlyIfNoPrediction: boolean;
  adminNewRound: boolean;
  adminRoundSummary: boolean;
};

const DEFAULT_SETTINGS: NotifSettings = {
  matchReminderMinutes: [],
  onlyIfNoPrediction: true,
  adminNewRound: false,
  adminRoundSummary: false,
};

const STORAGE_KEY = "notif_settings_v1";

const TIME_OPTIONS = [
  { value: 30, label: "חצי שעה לפני" },
  { value: 60, label: "שעה לפני" },
  { value: 120, label: "שעתיים לפני" },
  { value: 300, label: "5 שעות לפני" },
  { value: 720, label: "12 שעות לפני" },
];

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className={`relative shrink-0 w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none ${on ? "bg-primary" : "bg-gray-300"}`}
      role="switch"
      aria-checked={on}
    >
      <span
        className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-all duration-200 ${on ? "right-1" : "left-1"}`}
      />
    </button>
  );
}

export default function NotificationsModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [settings, setSettings] = useState<NotifSettings>(DEFAULT_SETTINGS);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");

  useEffect(() => {
    if (!open) return;
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermission(Notification.permission);
    } else {
      setPermission("unsupported");
    }
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(stored) });
      } catch {}
    }
  }, [open]);

  const save = (s: NotifSettings) => {
    setSettings(s);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  };

  const toggleMinute = (min: number) => {
    const arr = settings.matchReminderMinutes.includes(min)
      ? settings.matchReminderMinutes.filter((m) => m !== min)
      : [...settings.matchReminderMinutes, min];
    save({ ...settings, matchReminderMinutes: arr });
  };

  const requestPermission = async () => {
    if (!("Notification" in window)) return;
    const result = await Notification.requestPermission();
    setPermission(result);
  };

  const hasMatchReminders = settings.matchReminderMinutes.length > 0;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          dir="rtl"
          className="fixed left-[50%] top-[50%] z-50 w-full max-w-sm translate-x-[-50%] translate-y-[-50%] rounded-2xl overflow-hidden shadow-2xl duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 max-h-[90vh] flex flex-col"
        >
          <DialogPrimitive.Close className="absolute right-3 top-3 text-white/60 hover:text-white transition-colors focus:outline-none z-10">
            <X className="w-5 h-5" />
          </DialogPrimitive.Close>

          {/* Header */}
          <div className="bg-primary px-6 pt-6 pb-5 text-center shrink-0">
            <div className="flex justify-center mb-3">
              <div className="bg-white/15 rounded-full p-3">
                <Bell className="w-7 h-7 text-white" />
              </div>
            </div>
            <DialogTitle className="text-white text-xl font-extrabold">התראות</DialogTitle>
            <p className="text-white/60 text-sm mt-1 font-medium">הגדר מתי לקבל עדכונים לטלפון</p>
          </div>

          {/* Dev banner */}
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 flex items-center gap-2 shrink-0">
            <span className="text-base shrink-0">🚧</span>
            <div>
              <p className="text-xs font-bold text-amber-800 leading-snug">פיצ'ר זה בתהליך פיתוח</p>
              <p className="text-[11px] text-amber-700 leading-snug mt-0.5">
                ניתן להגדיר העדפות — ההתראות עצמן יופעלו בקרוב כשהפיצ'ר יושק
              </p>
            </div>
          </div>

          <div className="bg-white flex-1 overflow-y-auto">
            {/* Permission strip */}
            <div className="px-5 pt-4 pb-2">
              {permission === "granted" ? (
                <div className="flex items-center gap-2.5 bg-green-50 border border-green-200 rounded-xl px-4 py-3">
                  <div className="bg-green-500 rounded-full p-1 shrink-0">
                    <Check className="w-3.5 h-3.5 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-green-800">התראות מאושרות</p>
                    <p className="text-xs text-green-600 mt-0.5">ההגדרות שלך נשמרות אוטומטית</p>
                  </div>
                </div>
              ) : permission === "denied" ? (
                <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                  <p className="text-sm font-bold text-red-700 mb-0.5">התראות חסומות בדפדפן</p>
                  <p className="text-xs text-red-600 leading-relaxed">
                    כדי לאפשר: הגדרות דפדפן ← פרטיות ← התראות ← אפשר לאתר זה
                  </p>
                </div>
              ) : permission === "unsupported" ? (
                <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                  <p className="text-xs text-amber-700 leading-relaxed">
                    הדפדפן הנוכחי לא תומך בהתראות. ראה הוראות אייפון למטה.
                  </p>
                </div>
              ) : (
                <button
                  onClick={requestPermission}
                  className="w-full flex items-center justify-center gap-2 bg-primary text-white font-bold text-sm rounded-xl px-4 py-3 hover:opacity-90 active:scale-[0.98] transition-all shadow-sm"
                >
                  <Bell className="w-4 h-4" />
                  הפעל התראות
                </button>
              )}
            </div>

            {/* Section 1 — match reminders */}
            <div className="px-5 pt-4">
              <p className="text-[11px] font-extrabold text-gray-400 uppercase tracking-widest mb-3">
                התראות לפני נעילת משחקים
              </p>
              <p className="text-xs text-gray-500 mb-3 leading-relaxed">
                בחר כמה זמן לפני נעילת המשחק לקבל תזכורת. ניתן לסמן יותר מאפשרות אחת.
              </p>
              <div className="flex flex-wrap gap-2">
                {TIME_OPTIONS.map((opt) => {
                  const active = settings.matchReminderMinutes.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      onClick={() => toggleMinute(opt.value)}
                      className={`px-3.5 py-2 rounded-full text-[13px] font-semibold border transition-all active:scale-95 ${
                        active
                          ? "bg-primary text-white border-primary shadow-sm"
                          : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <AnimatePresence>
                {hasMatchReminders && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-3 overflow-hidden"
                  >
                    <div className="bg-gray-50 rounded-xl border border-gray-200">
                      <button
                        onClick={() =>
                          save({ ...settings, onlyIfNoPrediction: !settings.onlyIfNoPrediction })
                        }
                        className="w-full flex items-center justify-between px-4 py-3 gap-3"
                      >
                        <div className="text-right">
                          <p className="text-sm font-semibold text-gray-800">שלח רק אם לא שלחתי ניחוש</p>
                          <p className="text-xs text-gray-500 mt-0.5 leading-snug">
                            {settings.onlyIfNoPrediction
                              ? "לא תקבל תזכורת אם כבר ניחשת"
                              : "תקבל תזכורת בכל מקרה"}
                          </p>
                        </div>
                        <Toggle
                          on={settings.onlyIfNoPrediction}
                          onToggle={() =>
                            save({ ...settings, onlyIfNoPrediction: !settings.onlyIfNoPrediction })
                          }
                        />
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Divider */}
            <div className="h-px bg-gray-100 mx-5 mt-4" />

            {/* Section 2 — admin notifications */}
            <div className="px-5 pt-4">
              <p className="text-[11px] font-extrabold text-gray-400 uppercase tracking-widest mb-3">
                התראות פרסום מנהל
              </p>
              <div className="space-y-2">
                <div className="bg-gray-50 rounded-xl border border-gray-200">
                  <button
                    onClick={() => save({ ...settings, adminNewRound: !settings.adminNewRound })}
                    className="w-full flex items-center justify-between px-4 py-3.5 gap-3"
                  >
                    <div className="text-right">
                      <p className="text-sm font-semibold text-gray-800">מחזור חדש נפתח</p>
                      <p className="text-xs text-gray-500 mt-0.5">כשמנהל פותח מחזור חדש לניחושים</p>
                    </div>
                    <Toggle
                      on={settings.adminNewRound}
                      onToggle={() => save({ ...settings, adminNewRound: !settings.adminNewRound })}
                    />
                  </button>
                </div>

                <div className="bg-gray-50 rounded-xl border border-gray-200">
                  <button
                    onClick={() =>
                      save({ ...settings, adminRoundSummary: !settings.adminRoundSummary })
                    }
                    className="w-full flex items-center justify-between px-4 py-3.5 gap-3"
                  >
                    <div className="text-right">
                      <p className="text-sm font-semibold text-gray-800">סיכום מחזור פורסם</p>
                      <p className="text-xs text-gray-500 mt-0.5">כשמנהל מסכם מחזור ומפרסם ניקוד</p>
                    </div>
                    <Toggle
                      on={settings.adminRoundSummary}
                      onToggle={() =>
                        save({ ...settings, adminRoundSummary: !settings.adminRoundSummary })
                      }
                    />
                  </button>
                </div>
              </div>
            </div>

            {/* iOS note */}
            <div className="mx-5 mt-4 mb-5 bg-blue-50 rounded-xl border border-blue-200 p-4">
              <div className="flex items-start gap-3">
                <Smartphone className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-blue-800 mb-2">אייפון iOS 16.4 ומעלה</p>
                  <p className="text-xs text-blue-700 leading-relaxed mb-2.5">
                    אייפון תומך בהתראות רק כשהאתר מותקן כאפליקציה על מסך הבית.
                    יש לבצע את השלבים הבאים בספארי:
                  </p>
                  <ol className="space-y-1.5">
                    {[
                      "פתחו את האתר ב-Safari (לא Chrome / Firefox)",
                      <>לחצו על כפתור השיתוף <span className="font-bold text-blue-800">⬆</span> בתחתית המסך</>,
                      <>בחרו <span className="font-bold text-blue-800">״הוסף למסך הבית״</span> ואשרו</>,
                      "סגרו את Safari ופתחו את האיקון החדש ממסך הבית",
                      "אשרו קבלת התראות כשתתבקשו",
                    ].map((step, i) => (
                      <li key={i} className="flex gap-2 text-xs text-blue-700 leading-relaxed">
                        <span className="font-extrabold text-blue-500 shrink-0">{i + 1}.</span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPortal>
    </DialogPrimitive.Root>
  );
}
