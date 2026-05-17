import { MatchWithDetails } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { CheckCircle2, XCircle, Check, Calendar, Clock, Lock, LockOpen, Send } from "lucide-react";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

interface MatchCardProps {
  match: MatchWithDetails;
  isFinished: boolean;
  predictedHome?: number | null;
  predictedAway?: number | null;
  onPredictionChange?: (home: number | null, away: number | null) => void;
  canEdit?: boolean;
  onSubmit?: () => void;
  isSubmitting?: boolean;
}

export default function MatchCard({
  match,
  isFinished,
  predictedHome,
  predictedAway,
  onPredictionChange,
  canEdit,
  onSubmit,
  isSubmitting,
}: MatchCardProps) {
  const isLocked = match.matchStatus === "LOCKED";
  const { toast } = useToast();

  const homeWinPct = match.stats.homeWinPct || 0;
  const drawPct = match.stats.drawPct || 0;
  const awayWinPct = match.stats.awayWinPct || 0;

  const handleHomeChange = (val: string) => {
    if (!onPredictionChange || isLocked || isFinished) return;
    const num = parseInt(val);
    if (!isNaN(num) && num > 9) {
      toast({ title: "מספר לא תקין", description: "הזן מספר בין 0 ל-9", variant: "destructive" });
      return;
    }
    onPredictionChange(isNaN(num) ? null : num, predictedAway ?? null);
  };

  const handleAwayChange = (val: string) => {
    if (!onPredictionChange || isLocked || isFinished) return;
    const num = parseInt(val);
    if (!isNaN(num) && num > 9) {
      toast({ title: "מספר לא תקין", description: "הזן מספר בין 0 ל-9", variant: "destructive" });
      return;
    }
    onPredictionChange(predictedHome ?? null, isNaN(num) ? null : num);
  };

  const pts = match.pointsEarned;
  const hasPrediction = predictedHome !== undefined && predictedHome !== null
    && predictedAway !== undefined && predictedAway !== null;
  const canSubmitMatch = canEdit && !isLocked && !isFinished && hasPrediction;

  const renderFinishedScore = () => {
    const hasScore = match.homeScore != null && match.awayScore != null;
    const hasPred = !!match.userPrediction;

    if (!hasScore) {
      return <div className="text-sm text-muted-foreground bg-muted px-3 py-2 rounded-lg">ממתין לתוצאה</div>;
    }

    const effectivePts = hasPred ? (pts ?? 0) : 0;
    const isExact = effectivePts > 0 && effectivePts % 3 === 0;
    const isDirection = effectivePts > 0 && effectivePts % 3 !== 0;
    const badgeColor =
      isExact ? "bg-green-100 text-green-900 dark:bg-green-900/30 dark:text-green-200" :
      isDirection ? "bg-amber-100 text-amber-900 dark:bg-amber-900/30 dark:text-amber-200" :
      "bg-red-100 text-red-900 dark:bg-red-900/30 dark:text-red-200";
    const iconColor =
      isExact ? "text-green-600 dark:text-green-400" :
      isDirection ? "text-amber-500 dark:text-amber-400" :
      "text-red-600 dark:text-red-400";
    const icon =
      isExact ? <CheckCircle2 className={`w-4 h-4 ${iconColor}`} /> :
      isDirection ? <Check className={`w-4 h-4 ${iconColor}`} /> :
      <XCircle className={`w-4 h-4 ${iconColor}`} />;

    return (
      <div className="flex flex-col items-center gap-2">
        <div className="text-[10px] font-semibold text-muted-foreground/60 uppercase tracking-widest">תוצאה סופית</div>
        <div dir="rtl" className="flex items-center gap-1 text-3xl font-black tracking-tight font-mono">
          <span>{match.homeScore}</span>
          <span className="text-muted-foreground/50 text-xl">-</span>
          <span>{match.awayScore}</span>
        </div>

        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl text-sm font-semibold ${badgeColor}`}
        >
          <div dir="ltr" className="flex items-center gap-1">
            {icon}
            {hasPred ? (
              <>
                <div dir="rtl" className="flex items-center gap-0.5 font-black font-mono text-base leading-none tracking-tight">
                  <span>{match.userPrediction!.predictedHome}</span>
                  <span className="opacity-60">-</span>
                  <span>{match.userPrediction!.predictedAway}</span>
                </div>
                <span className="opacity-50">:</span>
                <span className="font-medium">הניחוש שלך</span>
              </>
            ) : (
              <span className="font-medium">לא שלחת ניחוש</span>
            )}
          </div>
          <div dir="ltr" className="flex items-center gap-1 text-xs opacity-80">
            <span className="font-bold">{effectivePts}</span>
            <span className="opacity-50">:</span>
            <span>נקודות</span>
          </div>
        </motion.div>
      </div>
    );
  };

  const renderLockedPrediction = () => {
    const hasPred = predictedHome !== undefined && predictedHome !== null
      && predictedAway !== undefined && predictedAway !== null;
    if (hasPred) {
      return (
        <div className="flex flex-col items-center gap-1">
          <span className="text-[11px] text-muted-foreground font-medium">הניחוש שלך</span>
          <div dir="rtl" className="flex items-center gap-2 text-2xl font-black font-mono bg-primary/10 border-2 border-primary/30 rounded-xl px-4 py-2">
            <span>{predictedHome}</span>
            <span className="text-muted-foreground text-lg">-</span>
            <span>{predictedAway}</span>
          </div>
        </div>
      );
    }
    return (
      <div className="flex flex-col items-center gap-1.5">
        <div dir="ltr" className="text-2xl font-black font-mono text-muted-foreground/25">- : -</div>
        <span className="text-[11px] text-red-500 dark:text-red-400 font-medium">לא שלחת ניחוש</span>
        <span className="text-[10px] font-bold text-red-700 bg-red-50 border border-red-200 dark:text-red-300 dark:bg-red-900/30 dark:border-red-800 px-2 py-0.5 rounded-full">0 נק'</span>
      </div>
    );
  };

  return (
    <Card className="overflow-hidden border-border/50 shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-0">
        {match.matchDate ? (() => {
          const d = new Date(match.matchDate);
          const dayName = d.toLocaleDateString("he-IL", { weekday: "long" });
          const fullDate = d.toLocaleDateString("he-IL", { day: "numeric", month: "long", year: "numeric" });
          const timeStr = d.toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" });
          return (
            <div className="flex items-center justify-between px-4 py-2 bg-primary/10 border-b border-primary/20 gap-2">
              <div className="flex items-center gap-1.5 text-xs text-primary font-bold shrink-0">
                <Calendar className="w-3 h-3" />
                <span>{dayName}</span>
                <span className="text-primary/30 font-light">|</span>
                <span>{fullDate}</span>
                <span className="text-primary/30 font-light">|</span>
                <Clock className="w-3 h-3" />
                <span dir="ltr">{timeStr}</span>
              </div>
              {!isFinished && (
                isLocked
                  ? <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                  : <LockOpen className="w-4 h-4 text-green-600 shrink-0" />
              )}
              {!isFinished && match.matchSubmittedCount > 0 && (
                <span className="text-[11px] font-semibold bg-primary/10 text-primary px-2 py-0.5 rounded-full border border-primary/20 shrink-0">
                  {match.matchSubmittedCount} ניחשו
                </span>
              )}
            </div>
          );
        })() : (
          !isFinished && match.matchSubmittedCount > 0 && (
            <div className="px-4 py-1.5 bg-primary/10 border-b border-primary/20 flex justify-end">
              <span className="text-[11px] font-semibold bg-primary/10 text-primary px-2 py-0.5 rounded-full border border-primary/20">
                {match.matchSubmittedCount} ניחשו
              </span>
            </div>
          )
        )}

        <div className="p-4">
          <div dir="rtl" className="flex items-center justify-between gap-4">
            <div className="flex flex-col items-center flex-1 gap-2">
              <Avatar className="w-12 h-12 border-2 border-muted shadow-sm">
                <AvatarImage src={match.homeLogoUrl || undefined} alt={match.homeTeam} />
                <AvatarFallback className="bg-primary/5 text-primary font-bold text-sm">
                  {match.homeTeam.substring(0, 2)}
                </AvatarFallback>
              </Avatar>
              <span className="font-bold text-sm text-center line-clamp-2">{match.homeTeam}</span>
            </div>

            <div className="flex flex-col items-center justify-center shrink-0 min-w-[100px]">
              {isFinished ? (
                renderFinishedScore()
              ) : isLocked ? (
                <div className="flex flex-col items-center gap-2">
                  {renderLockedPrediction()}
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 dark:text-amber-300 dark:bg-amber-900/30 dark:border-amber-700 px-2 py-1 rounded-full">
                    <span>הניחוש נעול</span>
                  </div>
                </div>
              ) : (
                <div dir="rtl" className="flex items-center gap-2">
                  <div className="flex flex-col items-center gap-0.5">
                    <Input
                      type="number"
                      min="0"
                      max="9"
                      className="w-12 h-14 text-center text-xl font-bold p-0 rounded-xl bg-muted/20 border-2 focus-visible:ring-accent font-mono"
                      value={predictedHome !== undefined && predictedHome !== null ? predictedHome : ""}
                      onChange={(e) => handleHomeChange(e.target.value)}
                      placeholder="-"
                    />
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">בית</span>
                  </div>
                  <span className="text-muted-foreground font-bold mb-4">-</span>
                  <div className="flex flex-col items-center gap-0.5">
                    <Input
                      type="number"
                      min="0"
                      max="9"
                      className="w-12 h-14 text-center text-xl font-bold p-0 rounded-xl bg-muted/20 border-2 focus-visible:ring-accent font-mono"
                      value={predictedAway !== undefined && predictedAway !== null ? predictedAway : ""}
                      onChange={(e) => handleAwayChange(e.target.value)}
                      placeholder="-"
                    />
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">חוץ</span>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col items-center flex-1 gap-2">
              <Avatar className="w-12 h-12 border-2 border-muted shadow-sm">
                <AvatarImage src={match.awayLogoUrl || undefined} alt={match.awayTeam} />
                <AvatarFallback className="bg-primary/5 text-primary font-bold text-sm">
                  {match.awayTeam.substring(0, 2)}
                </AvatarFallback>
              </Avatar>
              <span className="font-bold text-sm text-center line-clamp-2">{match.awayTeam}</span>
            </div>
          </div>
        </div>

        {canEdit && !isLocked && !isFinished && (
          <div className="px-4 pb-4 flex justify-center">
            <Button
              size="sm"
              className="gap-1.5 font-bold px-6"
              onClick={onSubmit}
              disabled={isSubmitting || !canSubmitMatch}
            >
              <Send className="w-3.5 h-3.5" />
              {isSubmitting
                ? "שולח..."
                : match.userPrediction
                ? "עדכן ניחוש"
                : "שלח ניחוש"}
            </Button>
          </div>
        )}

        {!isFinished && match.stats.totalPredictions > 0 && (
          <div className="px-4 pb-3">
            <div dir="rtl" className="flex justify-between text-[10px] text-muted-foreground mb-1 font-medium px-1">
              <span className="text-green-700 dark:text-green-400 font-semibold">({homeWinPct}%) {match.homeTeam}</span>
              <span>({drawPct}%) תיקו</span>
              <span className="text-blue-600 dark:text-blue-400 font-semibold">({awayWinPct}%) {match.awayTeam}</span>
            </div>
            <div dir="rtl" className="flex h-1.5 w-full rounded-full overflow-hidden bg-muted">
              <div style={{ width: `${homeWinPct}%` }} className="bg-green-500 transition-all duration-500" />
              <div style={{ width: `${drawPct}%` }} className="bg-slate-300 transition-all duration-500" />
              <div style={{ width: `${awayWinPct}%` }} className="bg-blue-500 transition-all duration-500" />
            </div>
            <div className="text-[10px] text-center text-muted-foreground/60 mt-1">
              מבוסס על {match.stats.totalPredictions} ניחושים
            </div>
          </div>
        )}

        {isFinished && match.homeScore != null && match.awayScore != null && match.stats.exactCount != null && match.stats.directionCount != null && match.stats.totalPredictions > 0 && (
          <MatchResultStats
            total={match.stats.totalPredictions}
            exactCount={match.stats.exactCount}
            directionCount={match.stats.directionCount}
          />
        )}
      </CardContent>
    </Card>
  );
}

function MatchResultStats({ total, exactCount, directionCount }: { total: number; exactCount: number; directionCount: number }) {
  const missedCount = total - exactCount - directionCount;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="mx-3 mb-3 rounded-xl overflow-hidden border border-border/60 bg-gradient-to-b from-muted/30 to-muted/10"
    >
      <div className="px-3 pt-2.5 pb-2.5">
        <div className="text-[10px] font-bold text-muted-foreground/70 uppercase tracking-widest text-center mb-2">
          פגיעות כל המשתתפים למשחק זה
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <div className="flex flex-col items-center gap-0.5 bg-emerald-50 border border-emerald-200/70 dark:bg-emerald-900/20 dark:border-emerald-700/50 rounded-lg px-1 py-2">
            <span className="text-[18px] leading-none">🎯</span>
            <span className="text-base font-black text-emerald-700 dark:text-emerald-300 leading-tight">{exactCount}</span>
            <span className="text-[9px] text-emerald-500/80 dark:text-emerald-400/80 font-medium text-center leading-tight">מדויק</span>
          </div>

          <div className="flex flex-col items-center gap-0.5 bg-amber-50 border border-amber-200/70 dark:bg-amber-900/20 dark:border-amber-700/50 rounded-lg px-1 py-2">
            <span className="text-[18px] leading-none">↗️</span>
            <span className="text-base font-black text-amber-700 dark:text-amber-300 leading-tight">{directionCount}</span>
            <span className="text-[9px] text-amber-500/80 dark:text-amber-400/80 font-medium text-center leading-tight">כיוון נכון</span>
          </div>

          <div className="flex flex-col items-center gap-0.5 bg-red-50 border border-red-200/70 dark:bg-red-900/20 dark:border-red-700/50 rounded-lg px-1 py-2">
            <span className="text-[18px] leading-none">❌</span>
            <span className="text-base font-black text-red-700 dark:text-red-300 leading-tight">{missedCount}</span>
            <span className="text-[9px] text-red-500/80 dark:text-red-400/80 font-medium text-center leading-tight">פספסו</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
