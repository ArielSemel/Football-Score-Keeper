import { useState, useEffect } from "react";
import {
  useAdminGetRounds,
  getAdminGetRoundsQueryKey,
  useAdminGetMatches,
  getAdminGetMatchesQueryKey,
  useAdminSetMatchResult
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { CheckCircle2, Save, AlertTriangle } from "lucide-react";

export default function ResultsTab() {
  const [selectedRoundId, setSelectedRoundId] = useState<string>("");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [scores, setScores] = useState<Record<number, { home: string; away: string }>>({});
  const [isSavingAll, setIsSavingAll] = useState(false);

  const { data: rounds } = useAdminGetRounds({
    query: { queryKey: getAdminGetRoundsQueryKey() }
  });

  const roundIdNum = selectedRoundId ? parseInt(selectedRoundId) : 0;
  const selectedRound = rounds?.find(r => r.id.toString() === selectedRoundId);
  const isRoundLocked = selectedRound?.status === "LOCKED";
  const isRoundFinished = selectedRound?.status === "FINISHED";
  const canEditResults = isRoundLocked || isRoundFinished;

  const { data: matches, isLoading: isLoadingMatches } = useAdminGetMatches(
    roundIdNum,
    {
      query: {
        queryKey: getAdminGetMatchesQueryKey(roundIdNum),
        enabled: !!selectedRoundId && !isNaN(roundIdNum)
      }
    }
  );

  const setResultMutation = useAdminSetMatchResult();

  useEffect(() => {
    if (!matches) return;
    const initial: Record<number, { home: string; away: string }> = {};
    matches.forEach(m => {
      initial[m.id] = {
        home: m.homeScore != null ? m.homeScore.toString() : "",
        away: m.awayScore != null ? m.awayScore.toString() : ""
      };
    });
    setScores(initial);
  }, [matches]);

  const handleSaveAll = async () => {
    if (!matches?.length || !canEditResults) return;

    const toSave = matches.filter(m => {
      const s = scores[m.id];
      return s && s.home !== "" && s.away !== "" && !isNaN(parseInt(s.home)) && !isNaN(parseInt(s.away));
    });

    if (toSave.length === 0) {
      toast({ title: "שגיאה", description: "יש למלא לפחות תוצאה אחת", variant: "destructive" });
      return;
    }

    setIsSavingAll(true);
    let ok = 0;
    let fail = 0;

    for (const match of toSave) {
      const homeScore = parseInt(scores[match.id].home);
      const awayScore = parseInt(scores[match.id].away);

      await new Promise<void>(resolve => {
        setResultMutation.mutate(
          { matchId: match.id, data: { homeScore, awayScore } },
          {
            onSuccess: () => { ok++; resolve(); },
            onError: () => { fail++; resolve(); }
          }
        );
      });
    }

    setIsSavingAll(false);
    queryClient.invalidateQueries({ queryKey: getAdminGetMatchesQueryKey(roundIdNum) });
    queryClient.invalidateQueries({ queryKey: getAdminGetRoundsQueryKey() });

    if (ok > 0) {
      toast({
        title: "תוצאות נשמרו",
        description: `${ok} תוצאות נשמרו בהצלחה${fail > 0 ? `, ${fail} נכשלו` : ""}`
      });
    } else {
      toast({ title: "שגיאה", description: "לא ניתן לשמור תוצאות", variant: "destructive" });
    }
  };

  const filledCount = matches?.filter(m => {
    const s = scores[m.id];
    return s && s.home !== "" && s.away !== "";
  }).length ?? 0;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>הזנת תוצאות אמת</CardTitle>
          <CardDescription>
            ניתן להזין תוצאות רק כאשר המחזור במצב <strong>נעול</strong>. לאחר הזנת כל התוצאות, שנה את סטטוס המחזור ל-"הסתיים" כדי לחשב נקודות.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Select
            value={selectedRoundId}
            onValueChange={(val) => {
              setSelectedRoundId(val);
              setScores({});
            }}
          >
            <SelectTrigger className="max-w-xs">
              <SelectValue placeholder="בחר מחזור" />
            </SelectTrigger>
            <SelectContent dir="rtl" position="popper" className="max-h-64 overflow-y-auto">
              {rounds?.map(r => (
                <SelectItem key={r.id} value={r.id.toString()}>
                  מחזור {r.number}{r.isGolden ? " ✨" : ""} —{" "}
                  {r.status === "OPEN" ? "פתוח" : r.status === "LOCKED" ? "נעול" : "הסתיים"}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {selectedRoundId && (
        <>
          {!canEditResults && (
            <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-lg p-4">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <div>
                <p className="font-bold text-sm">המחזור פתוח לניחושים</p>
                <p className="text-xs mt-0.5">יש לנעול את המחזור לפני הזנת תוצאות.</p>
              </div>
            </div>
          )}
          {isRoundFinished && (
            <div className="flex items-center gap-3 bg-blue-50 border border-blue-200 text-blue-800 rounded-lg p-4">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <div>
                <p className="font-bold text-sm">מחזור שהסתיים — עריכת תוצאה תחשב מחדש נקודות</p>
                <p className="text-xs mt-0.5">ניתן לתקן תוצאה שגויה. לאחר השמירה הנקודות יחושבו מחדש אוטומטית.</p>
              </div>
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle>תוצאות מחזור {selectedRound?.number}</CardTitle>
              {canEditResults && (
                <CardDescription>
                  הזן בית-חוץ עבור כל משחק. ✓ = תוצאה כבר שמורה.
                </CardDescription>
              )}
            </CardHeader>
            <CardContent>
              {isLoadingMatches ? (
                <div className="text-center p-4">טוען משחקים...</div>
              ) : !matches?.length ? (
                <div className="text-center p-4 text-muted-foreground border border-dashed rounded-lg">אין משחקים במחזור זה</div>
              ) : (
                <div className="space-y-3">
                  {matches.map((match, idx) => {
                    const savedHome = match.homeScore != null ? match.homeScore.toString() : null;
                    const savedAway = match.awayScore != null ? match.awayScore.toString() : null;
                    const hasSaved = savedHome !== null && savedAway !== null;
                    const currentHome = scores[match.id]?.home ?? "";
                    const currentAway = scores[match.id]?.away ?? "";
                    const isEdited = hasSaved && (currentHome !== savedHome || currentAway !== savedAway);

                    return (
                      <div key={match.id} className="border rounded-xl p-3 bg-card">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground w-5 shrink-0 text-center">{idx + 1}</span>

                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <Avatar className="w-7 h-7 shrink-0">
                              <AvatarImage src={match.homeLogoUrl || undefined} />
                              <AvatarFallback className="text-xs">{match.homeTeam.substring(0, 2)}</AvatarFallback>
                            </Avatar>
                            <span className="font-bold text-sm truncate">{match.homeTeam}</span>
                          </div>

                          <div className="flex flex-col items-center gap-0.5 shrink-0">
                            <div dir="rtl" className="flex items-center gap-1">
                              <div className="flex flex-col items-center gap-0.5">
                                <span className="text-[10px] text-muted-foreground font-medium">בית</span>
                                <Input
                                  type="number"
                                  min={0}
                                  disabled={!canEditResults}
                                  className="w-12 text-center font-bold text-base h-9 px-1"
                                  placeholder="-"
                                  value={currentHome}
                                  onChange={e => setScores(s => ({ ...s, [match.id]: { ...s[match.id], home: e.target.value } }))}
                                />
                              </div>
                              <span className="font-bold text-muted-foreground mt-4">-</span>
                              <div className="flex flex-col items-center gap-0.5">
                                <span className="text-[10px] text-muted-foreground font-medium">חוץ</span>
                                <Input
                                  type="number"
                                  min={0}
                                  disabled={!canEditResults}
                                  className="w-12 text-center font-bold text-base h-9 px-1"
                                  placeholder="-"
                                  value={currentAway}
                                  onChange={e => setScores(s => ({ ...s, [match.id]: { ...s[match.id], away: e.target.value } }))}
                                />
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 flex-1 min-w-0 justify-end">
                            <span className="font-bold text-sm truncate">{match.awayTeam}</span>
                            <Avatar className="w-7 h-7 shrink-0">
                              <AvatarImage src={match.awayLogoUrl || undefined} />
                              <AvatarFallback className="text-xs">{match.awayTeam.substring(0, 2)}</AvatarFallback>
                            </Avatar>
                          </div>

                          <div className="w-6 shrink-0 flex justify-center">
                            {hasSaved && !isEdited && (
                              <CheckCircle2 className="w-5 h-5 text-green-500" />
                            )}
                            {isEdited && (
                              <Badge variant="outline" className="text-[10px] px-1 py-0 text-amber-600 border-amber-400">שונה</Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {canEditResults && (
                    <div className="flex items-center justify-between pt-4 border-t">
                      <span className="text-sm text-muted-foreground">
                        {filledCount} מתוך {matches.length} תוצאות מולאו
                      </span>
                      <Button
                        onClick={handleSaveAll}
                        disabled={isSavingAll || filledCount === 0}
                        className="gap-2"
                      >
                        <Save className="w-4 h-4" />
                        {isSavingAll ? "שומר..." : `שמור תוצאות (${filledCount})`}
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
