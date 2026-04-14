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
            כיצד משחקים?
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5 text-sm leading-relaxed">

          <section className="space-y-1.5">
            <h3 className="font-bold text-base text-primary border-b pb-1">🎯 מטרת המשחק</h3>
            <p className="text-muted-foreground">יבוא בקרוב...</p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-bold text-base text-primary border-b pb-1">📝 כיצד מנחשים?</h3>
            <p className="text-muted-foreground">יבוא בקרוב...</p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-bold text-base text-primary border-b pb-1">🔄 סטטוס מחזור</h3>
            <div className="space-y-2">
              <div className="flex items-start gap-2">
                <span className="bg-green-100 text-green-800 text-xs font-bold px-2 py-0.5 rounded-full shrink-0 mt-0.5">פתוח</span>
                <p className="text-muted-foreground">יבוא בקרוב...</p>
              </div>
              <div className="flex items-start gap-2">
                <span className="bg-amber-100 text-amber-800 text-xs font-bold px-2 py-0.5 rounded-full shrink-0 mt-0.5">נעול</span>
                <p className="text-muted-foreground">יבוא בקרוב...</p>
              </div>
              <div className="flex items-start gap-2">
                <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2 py-0.5 rounded-full shrink-0 mt-0.5">הסתיים</span>
                <p className="text-muted-foreground">יבוא בקרוב...</p>
              </div>
            </div>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-bold text-base text-primary border-b pb-1">⭐ מערכת הניקוד</h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                <span className="font-black text-green-700 text-lg">3 נק'</span>
                <span className="text-green-800 font-medium">יבוא בקרוב...</span>
              </div>
              <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                <span className="font-black text-amber-700 text-lg">1 נק'</span>
                <span className="text-amber-800 font-medium">יבוא בקרוב...</span>
              </div>
              <div className="flex items-center justify-between bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                <span className="font-black text-red-700 text-lg">0 נק'</span>
                <span className="text-red-800 font-medium">יבוא בקרוב...</span>
              </div>
            </div>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-bold text-base text-primary border-b pb-1">🏆 טבלת הדירוג</h3>
            <p className="text-muted-foreground">יבוא בקרוב...</p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-bold text-base text-primary border-b pb-1">🎁 הפרסים</h3>
            <div className="space-y-2">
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
            </div>
          </section>

        </div>
      </DialogContent>
    </Dialog>
  );
}
