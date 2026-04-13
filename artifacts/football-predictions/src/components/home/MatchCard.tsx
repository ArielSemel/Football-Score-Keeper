import { MatchWithDetails } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2, XCircle, MinusCircle } from "lucide-react";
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

  const renderResultBadge = () => {
    if (!isFinished || match.pointsEarned === undefined || match.pointsEarned === null) return null;
    
    if (match.pointsEarned === 3) {
      return (
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex items-center gap-1 text-green-600 bg-green-50 px-2 py-1 rounded-full text-xs font-bold border border-green-200">
          <CheckCircle2 className="w-3 h-3" />
          <span>בול פגיעה! (3 נק')</span>
        </motion.div>
      );
    }
    
    if (match.pointsEarned === 1) {
      return (
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex items-center gap-1 text-amber-600 bg-amber-50 px-2 py-1 rounded-full text-xs font-bold border border-amber-200">
          <CheckCircle2 className="w-3 h-3" />
          <span>כיוון נכון (1 נק')</span>
        </motion.div>
      );
    }
    
    return (
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex items-center gap-1 text-destructive bg-destructive/10 px-2 py-1 rounded-full text-xs font-bold border border-destructive/20">
        <XCircle className="w-3 h-3" />
        <span>פספוס (0 נק')</span>
      </motion.div>
    );
  };

  return (
    <Card className="overflow-hidden border-border/50 shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-0">
        {/* Match Header with Date/Time if available */}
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
          <div className="flex items-center justify-between gap-4">
            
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

            {/* Score / Inputs */}
            <div className="flex flex-col items-center justify-center shrink-0">
              {isFinished ? (
                <div className="flex flex-col items-center gap-2">
                  {match.homeScore != null && match.awayScore != null ? (
                    <div className="flex items-center gap-2 text-3xl font-black tracking-tight font-mono">
                      <span className="text-foreground">{match.homeScore}</span>
                      <span className="text-muted-foreground/50 text-xl">-</span>
                      <span className="text-foreground">{match.awayScore}</span>
                    </div>
                  ) : (
                    <div className="text-sm text-muted-foreground bg-muted px-3 py-2 rounded-lg">ממתין לתוצאה</div>
                  )}
                  {renderResultBadge()}
                  {match.userPrediction && (
                    <div className="text-xs text-muted-foreground mt-1 bg-muted px-2 py-1 rounded-md">
                      הניחוש שלך: <span className="font-mono font-bold">{match.userPrediction.predictedHome}-{match.userPrediction.predictedAway}</span>
                    </div>
                  )}
                  {!match.userPrediction && (
                    <div className="text-xs text-muted-foreground mt-1 bg-muted px-2 py-1 rounded-md">
                      לא הזנת ניחוש
                    </div>
                  )}
                </div>
              ) : isLocked ? (
                <div className="flex flex-col items-center gap-1">
                  {predictedHome !== null && predictedHome !== undefined && predictedAway !== null && predictedAway !== undefined ? (
                    <>
                      <div className="flex items-center gap-2 text-2xl font-black font-mono bg-primary/10 border-2 border-primary/30 rounded-xl px-4 py-2">
                        <span>{predictedHome}</span>
                        <span className="text-muted-foreground text-lg">-</span>
                        <span>{predictedAway}</span>
                      </div>
                      <span className="text-[11px] text-muted-foreground">הניחוש שלך</span>
                    </>
                  ) : (
                    <div className="text-sm text-muted-foreground bg-muted px-3 py-2 rounded-lg">לא הוזן ניחוש</div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2" dir="ltr">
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
        {(match.stats.totalPredictions > 0) && (
          <div className="px-4 pb-3">
            <div className="flex justify-between text-[10px] text-muted-foreground mb-1 font-medium px-1">
              <span>{match.homeTeam} ({homeWinPct}%)</span>
              <span>תיקו ({drawPct}%)</span>
              <span>{match.awayTeam} ({awayWinPct}%)</span>
            </div>
            <div className="flex h-1.5 w-full rounded-full overflow-hidden bg-muted">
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
