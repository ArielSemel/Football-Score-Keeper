import { MatchWithDetails } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { CheckCircle2, XCircle, Check } from "lucide-react";
import { motion } from "framer-motion";

interface MatchCardProps {
  match: MatchWithDetails;
  isLocked: boolean;
  isFinished: boolean;
  predictedHome?: number | null;
  predictedAway?: number | null;
  onPredictionChange?: (home: number | null, away: number | null) => void;
}

export default function MatchCard({ match, isLocked, isFinished, predictedHome, predictedAway, onPredictionChange }: MatchCardProps) {
  const homeWinPct = match.stats.homeWinPct || 0;
  const drawPct = match.stats.drawPct || 0;
  const awayWinPct = match.stats.awayWinPct || 0;

  const handleHomeChange = (val: string) => {
    if (!onPredictionChange || isLocked || isFinished) return;
    const num = parseInt(val);
    onPredictionChange(isNaN(num) ? null : num, predictedAway ?? null);
  };

  const handleAwayChange = (val: string) => {
    if (!onPredictionChange || isLocked || isFinished) return;
    const num = parseInt(val);
    onPredictionChange(predictedHome ?? null, isNaN(num) ? null : num);
  };

  const pts = match.pointsEarned;

  const predictionColorClass =
    pts === 3 ? "bg-green-50 border-green-300 text-green-800" :
    pts === 1 ? "bg-amber-50 border-amber-300 text-amber-800" :
    pts === 0 ? "bg-red-50 border-red-300 text-red-800" :
    "bg-muted border-muted-foreground/20 text-muted-foreground";

  const renderFinishedScore = () => {
    const hasScore = match.homeScore != null && match.awayScore != null;
    const hasPred = !!match.userPrediction;

    if (!hasScore) {
      return <div className="text-sm text-muted-foreground bg-muted px-3 py-2 rounded-lg">ממתין לתוצאה</div>;
    }

    return (
      <div className="flex flex-col items-center gap-2">
        {/* Actual result */}
        <div dir="ltr" className="flex items-center gap-1 text-3xl font-black tracking-tight font-mono">
          <span>{match.homeScore}</span>
          <span className="text-muted-foreground/50 text-xl">-</span>
          <span>{match.awayScore}</span>
        </div>

        {/* Points badge */}
        {hasPred && pts != null ? (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold border ${
              pts === 3 ? "text-green-700 bg-green-50 border-green-200" :
              pts === 1 ? "text-amber-700 bg-amber-50 border-amber-200" :
              "text-red-700 bg-red-50 border-red-200"
            }`}
          >
            {pts === 3 && <CheckCircle2 className="w-3 h-3" />}
            {pts === 1 && <Check className="w-3 h-3" />}
            {pts === 0 && <XCircle className="w-3 h-3" />}
            <span>
              {pts === 3 ? "בול פגיעה! (3 נק')" : pts === 1 ? "כיוון נכון (1 נק')" : "פספוס (0 נק')"}
            </span>
          </motion.div>
        ) : !hasPred ? (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold border text-red-700 bg-red-50 border-red-200"
          >
            <XCircle className="w-3 h-3" />
            <span>לא שלחת ניחוש (0 נק')</span>
          </motion.div>
        ) : null}

        {/* User's prediction — or "no prediction" note */}
        {hasPred ? (
          <div
            style={{ display: 'inline-grid', gridTemplateColumns: 'auto auto auto auto', alignItems: 'center', gap: '4px', direction: 'ltr' }}
            className={`px-3 py-1.5 rounded-lg border text-xs font-bold ${predictionColorClass}`}
          >
            <bdi>הניחוש שלך</bdi>
            <span>:</span>
            <span className="font-mono text-sm">
              {match.userPrediction!.predictedHome}-{match.userPrediction!.predictedAway}
            </span>
            {pts === 3 ? <CheckCircle2 className="w-3.5 h-3.5 text-green-600" /> :
             pts === 1 ? <Check className="w-3.5 h-3.5 text-amber-600" /> :
             <XCircle className="w-3.5 h-3.5 text-red-600" />}
          </div>
        ) : (
          <div className="text-[11px] text-red-500 font-medium">לא שלחת ניחוש במחזור זה</div>
        )}
      </div>
    );
  };

  const renderLockedPrediction = () => {
    const hasPred = predictedHome !== undefined && predictedHome !== null
      && predictedAway !== undefined && predictedAway !== null;
    if (hasPred) {
      return (
        <div className="flex flex-col items-center gap-1">
          <div dir="ltr" className="flex items-center gap-2 text-2xl font-black font-mono bg-primary/10 border-2 border-primary/30 rounded-xl px-4 py-2">
            <span>{predictedHome}</span>
            <span className="text-muted-foreground text-lg">-</span>
            <span>{predictedAway}</span>
          </div>
          <span className="text-[11px] text-muted-foreground">הניחוש שלך</span>
        </div>
      );
    }
    return (
      <div className="flex flex-col items-center gap-1.5">
        <div dir="ltr" className="text-2xl font-black font-mono text-muted-foreground/25">- : -</div>
        <span className="text-[11px] text-red-500 font-medium">לא שלחת ניחוש</span>
        <span className="text-[10px] font-bold text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full">0 נק'</span>
      </div>
    );
  };

  return (
    <Card className="overflow-hidden border-border/50 shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-0">
        {match.matchDate && (
          <div className="bg-muted/30 px-3 py-1.5 text-xs text-center text-muted-foreground border-b font-medium">
            {new Date(match.matchDate).toLocaleString("he-IL", {
              weekday: "long",
              month: "numeric",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit"
            })}
          </div>
        )}

        <div className="p-4">
          <div className="flex items-center justify-between gap-4" dir="ltr">

            {/* Home Team */}
            <div className="flex flex-col items-center flex-1 gap-2">
              <Avatar className="w-12 h-12 border-2 border-muted shadow-sm">
                <AvatarImage src={match.homeLogoUrl || undefined} alt={match.homeTeam} />
                <AvatarFallback className="bg-primary/5 text-primary font-bold text-sm">
                  {match.homeTeam.substring(0, 2)}
                </AvatarFallback>
              </Avatar>
              <span className="font-bold text-sm text-center line-clamp-2">{match.homeTeam}</span>
            </div>

            {/* Score / Prediction area */}
            <div className="flex flex-col items-center justify-center shrink-0 min-w-[100px]">
              {isFinished ? (
                renderFinishedScore()
              ) : isLocked ? (
                renderLockedPrediction()
              ) : (
                <div dir="ltr" className="flex items-center gap-2">
                  <Input
                    type="number"
                    min="0"
                    max="20"
                    className="w-12 h-14 text-center text-xl font-bold p-0 rounded-xl bg-muted/20 border-2 focus-visible:ring-accent font-mono"
                    value={predictedHome !== undefined && predictedHome !== null ? predictedHome : ""}
                    onChange={(e) => handleHomeChange(e.target.value)}
                    placeholder="-"
                  />
                  <span className="text-muted-foreground font-bold">-</span>
                  <Input
                    type="number"
                    min="0"
                    max="20"
                    className="w-12 h-14 text-center text-xl font-bold p-0 rounded-xl bg-muted/20 border-2 focus-visible:ring-accent font-mono"
                    value={predictedAway !== undefined && predictedAway !== null ? predictedAway : ""}
                    onChange={(e) => handleAwayChange(e.target.value)}
                    placeholder="-"
                  />
                </div>
              )}
            </div>

            {/* Away Team */}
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

        {/* Stats Bar */}
        {match.stats.totalPredictions > 0 && (
          <div className="px-4 pb-3" style={{ direction: 'ltr' }}>
            <div className="flex justify-between text-[10px] text-muted-foreground mb-1 font-medium px-1" style={{ direction: 'ltr' }}>
              <span className="text-green-700 font-semibold">{match.homeTeam} ({homeWinPct}%)</span>
              <span>תיקו ({drawPct}%)</span>
              <span className="text-blue-600 font-semibold">{match.awayTeam} ({awayWinPct}%)</span>
            </div>
            <div className="flex h-1.5 w-full rounded-full overflow-hidden bg-muted" style={{ direction: 'ltr' }}>
              <div style={{ width: `${homeWinPct}%` }} className="bg-green-500 transition-all duration-500" />
              <div style={{ width: `${drawPct}%` }} className="bg-slate-300 transition-all duration-500" />
              <div style={{ width: `${awayWinPct}%` }} className="bg-blue-500 transition-all duration-500" />
            </div>
            <div className="text-[10px] text-center text-muted-foreground/60 mt-1">
              מבוסס על {match.stats.totalPredictions} ניחושים
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
