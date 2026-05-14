import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BookOpen } from "lucide-react";

interface RulesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function RulesModal({ open, onOpenChange }: RulesModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl" className="max-w-md max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <BookOpen className="w-5 h-5 text-primary" />
            איך מתחרים?
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5 text-sm leading-relaxed">

          <section className="space-y-1.5">
            <h3 className="font-bold text-base text-primary border-b pb-1">🎯 מטרת המשחק</h3>
            <p>נחש את תוצאות משחקי הפלייאוף של ליגת העל וצבור כמה שיותר נקודות. בסיום כל המחזורים, שלושת המובילים בטבלה יזכו בפרסים.</p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-bold text-base text-primary border-b pb-1">📝 כיצד מנחשים?</h3>
            <p>בכל מחזור יפורסמו עד 7 משחקים. עליך להכניס את התוצאה שאתה צופה לכל משחק — כמה שערים תשיג קבוצת הבית וכמה קבוצת החוץ — ולשלוח את הניחושים לפני נעילת המחזור. ניתן לשנות את הניחושים כמה פעמים שרוצים עד שהמחזור יינעל.</p>
          </section>

          <section className="space-y-2">
            <h3 className="font-bold text-base text-primary border-b pb-1">🔄 סטטוס מחזור</h3>
            <div className="flex items-start gap-2">
              <span className="bg-green-100 text-green-800 text-xs font-bold px-2 py-0.5 rounded-full shrink-0 mt-0.5">פתוח</span>
              <p>המחזור פעיל וניתן להגיש ולעדכן ניחושים. <span className="font-semibold">כל משחק נועל אוטומטית 30 דקות לפני שריקת הפתיחה שלו.</span> המחזור כולו נועל ברגע שכל המשחקים בו נעולים. שעון הספירה לאחור למשחק הקרוב מוצג בראש העמוד.</p>
            </div>
            <div className="flex items-start gap-2">
              <span className="bg-amber-100 text-amber-800 text-xs font-bold px-2 py-0.5 rounded-full shrink-0 mt-0.5">נעול</span>
              <p>המחזור נסגר להגשות, הניחושים קפואים. המשחקים עדיין לא הסתיימו.</p>
            </div>
            <div className="flex items-start gap-2">
              <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2 py-0.5 rounded-full shrink-0 mt-0.5">הסתיים</span>
              <p>כל המשחקים של המחזור הסתיימו, התוצאות והנקודות יוצגו בכל משחק וטבלת הניקוד תתעדכן בהתאם לניקוד שצברת.</p>
            </div>
          </section>

          <section className="space-y-2">
            <h3 className="font-bold text-base text-primary border-b pb-1">⭐ מערכת הניקוד</h3>
            <div dir="rtl" className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-lg px-3 py-2.5">
              <span className="font-black text-green-700 text-xl w-10 shrink-0 text-center">3</span>
              <div className="flex flex-col">
                <span className="text-green-800 font-semibold">ניחשת את התוצאה המדויקת</span>
                <span className="text-green-700/70 text-xs">לדוגמה: ניחשת 2-1 והסתיים 2-1</span>
              </div>
            </div>
            <div dir="rtl" className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5">
              <span className="font-black text-amber-700 text-xl w-10 shrink-0 text-center">1</span>
              <div className="flex flex-col">
                <span className="text-amber-800 font-semibold">ניחשת נכון את הכיוון</span>
                <span className="text-amber-700/70 text-xs">מי ניצח או תיקו — אבל לא את התוצאה המדויקת</span>
              </div>
            </div>
            <div dir="rtl" className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5">
              <span className="font-black text-red-700 text-xl w-10 shrink-0 text-center">0</span>
              <div className="flex flex-col">
                <span className="text-red-800 font-semibold">הניחוש שגוי לחלוטין</span>
              </div>
            </div>
          </section>

          <section className="space-y-2">
            <h3 className="font-bold text-base border-b pb-1" style={{ color: "#c28500" }}>✨ מחזור זהב</h3>
            <p>בחלק מהמחזורים, המנהל יכול להכריז על <span className="font-semibold">מחזור זהב</span> — מחזור מיוחד בו הניקוד מוכפל:</p>
            <div dir="rtl" className="flex items-center gap-3 rounded-lg px-3 py-2.5" style={{ background: "#fef9e7", border: "1.5px solid #d97706" }}>
              <span className="font-black text-xl w-10 shrink-0 text-center" style={{ color: "#c28500" }}>6</span>
              <div className="flex flex-col">
                <span className="font-semibold" style={{ color: "#92400e" }}>ניחוש מדויק במחזור זהב</span>
                <span className="text-xs" style={{ color: "#a16207" }}>במקום 3 נקודות — מקבלים 6!</span>
              </div>
            </div>
            <div dir="rtl" className="flex items-center gap-3 rounded-lg px-3 py-2.5" style={{ background: "#fef9e7", border: "1.5px solid #d97706" }}>
              <span className="font-black text-xl w-10 shrink-0 text-center" style={{ color: "#c28500" }}>2</span>
              <div className="flex flex-col">
                <span className="font-semibold" style={{ color: "#92400e" }}>ניחוש כיוון נכון במחזור זהב</span>
                <span className="text-xs" style={{ color: "#a16207" }}>במקום נקודה אחת — מקבלים 2!</span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">מחזור זהב יסומן בבאנר מיוחד בראש הדף ובתיק המחזורים הקודמים.</p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-bold text-base text-primary border-b pb-1">🏆 טבלת הדירוג</h3>
            <p>הטבלה מציגה את כל המשתתפים ממוינים לפי נקודות מהגבוה לנמוך. הטבלה מתעדכנת בסיום כל מחזור.</p>
            <p className="font-semibold mt-1">שיוויון בנקודות:</p>
            <p>במקרה של שיוויון, הקדימות נקבעת לפי הסדר הבא:</p>
            <ol className="list-decimal list-inside space-y-1 pr-1">
              <li>מספר הניחושים המדויקים (פגיעות של 3 נקודות) — מי שיש לו יותר — קודם.</li>
              <li>מספר ניחושי הכיוון הנכון (פגיעות של 1 נקודה) — מי שיש לו יותר — קודם.</li>
              <li>תאריך הרשמה — מי שנרשם קודם למערכת — קודם.</li>
            </ol>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-bold text-base text-primary border-b pb-1">🥇 פודיום המחזור</h3>
            <p>בסיום כל מחזור מוצג <span className="font-semibold">פודיום המחזור</span> — שלושת המשתתפים שצברו את הכי הרבה נקודות באותו מחזור ספציפי. הפודיום מופיע בראש דף המחזור שהסתיים ובסיכום המחזורים הקודמים.</p>
            <p className="text-muted-foreground text-xs">שים לב: הפודיום מחושב לפי נקודות של המחזור הנוכחי בלבד, ולא לפי הטבלה הכוללת.</p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-bold text-base text-primary border-b pb-1">📊 סטטיסטיקה</h3>
            <p>בכל משחק מוצג גרף המראה כיצד המשתתפים ניחשו — כמה אחוזים ניחשו ניצחון לקבוצת הבית, תיקו, או ניצחון לקבוצת האורחים. הגרף מתעדכן בזמן אמת עם הגשת הניחושים.</p>
          </section>

          <section className="space-y-2">
            <h3 className="font-bold text-base text-primary border-b pb-1">🎁 הפרסים</h3>
            <div className="flex items-center gap-3 bg-accent/10 border border-accent/20 rounded-lg px-3 py-2">
              <span className="text-2xl">🥇</span>
              <div>
                <div className="font-bold">מקום ראשון</div>
                <div className="text-xs text-muted-foreground">פרס חתול 🐱</div>
              </div>
            </div>
            <div className="flex items-center gap-3 bg-muted/50 border border-muted rounded-lg px-3 py-2">
              <span className="text-2xl">🥈</span>
              <div>
                <div className="font-bold">מקום שני</div>
                <div className="text-xs text-muted-foreground">פרס ליוויתן 🐋</div>
              </div>
            </div>
            <div className="flex items-center gap-3 bg-amber-700/10 border border-amber-700/20 rounded-lg px-3 py-2">
              <span className="text-2xl">🥉</span>
              <div>
                <div className="font-bold">מקום שלישי</div>
                <div className="text-xs text-muted-foreground">פרס רכבת 🚂</div>
              </div>
            </div>
          </section>

        </div>
      </DialogContent>
    </Dialog>
  );
}
