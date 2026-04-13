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
import { CheckCircle2, Save } from "lucide-react";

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
    if (!matches?.length) return;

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
          { onSuccess: () => { ok++; resolve(); }, onError: () => { fail++; resolve(); } }
        );
      });
    }

    setIsSavingAll(false);
    queryClient.invalidateQueries({ queryKey: getAdminGetMatchesQueryKey(roundIdNum) });
    queryClient.invalidateQueries({ queryKey: getAdminGetRoundsQueryKey() });

    if (ok > 0) {
      toast({
        title: "תוצאות נשמרו",
        description: `${ok} תוצאות נשמרו בהצלחה${fail > 0 ? `, ${fail} נכשלו` : ""}. הניקוד חושב מחדש.`
      });
    } else {
      toast({ title: "שגיאה", description: "לא ניתן לשמור תוצאות", variant: "destructive" });
    }
  };

  const filledCount = matches?.filter(m => {
    const s = scores[m.id];
    return s && s.home !== "" && s.away !== "";
  }).length ?? 0;

  const selectedRound = rounds?.find(r => r.id.toString() === selectedRoundId);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>הזנת תוצאות אמת</CardTitle>
          <CardDescription>הזן את תוצאות כל המשחקים ולחץ "שמור תוצאות" — הניקוד יחושב אוטומטית</CardDescription>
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
              <SelectValue placeholder="בחר מחזור לעדכון תוצאות" />
            </SelectTrigger>
            <SelectContent dir="rtl">
              {rounds?.map(r => (
                <SelectItem key={r.id} value={r.id.toString()}>
                  מחזור {r.number} {r.status === "FINISHED" ? "(הסתיים)" : r.status === "LOCKED" ? "(נעול)" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {selectedRoundId && (
        <Card>
          <CardHeader>
            <CardTitle>תוצאות מחזור {selectedRound?.number}</CardTitle>
            <CardDescription>
              הזן את תוצאת כל משחק. שדות עם ✓ כבר נשמרו.
            </CardDescription>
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
                    <div key={match.id} className="border rounded-lg p-3 bg-card">
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-muted-foreground w-5 shrink-0">{idx + 1}.</span>

                        {/* Home */}
                        <div className="flex items-center gap-2 flex-1 justify-end">
                          <span className="font-bold text-sm">{match.homeTeam}</span>
                          <Avatar className="w-7 h-7">
                            <AvatarImage src={match.homeLogoUrl || undefined} />
                            <AvatarFallback className="text-xs">{match.homeTeam.substring(0, 2)}</AvatarFallback>
                          </Avatar>
                        </div>

                        {/* Score inputs */}
                        <div className="flex items-center gap-2 shrink-0" dir="ltr">
                          <Input
                            type="number"
                            min={0}
                            className="w-14 text-center font-bold text-lg"
                            placeholder="-"
                            value={currentHome}
                            onChange={e => setScores(s => ({ ...s, [match.id]: { ...s[match.id], home: e.target.value } }))}
                          />
                          <span className="font-bold text-muted-foreground">-</span>
                          <Input
                            type="number"
                            min={0}
                            className="w-14 text-center font-bold text-lg"
                            placeholder="-"
                            value={currentAway}
                            onChange={e => setScores(s => ({ ...s, [match.id]: { ...s[match.id], away: e.target.value } }))}
                          />
                        </div>

                        {/* Away */}
                        <div className="flex items-center gap-2 flex-1 justify-start">
                          <Avatar className="w-7 h-7">
                            <AvatarImage src={match.awayLogoUrl || undefined} />
                            <AvatarFallback className="text-xs">{match.awayTeam.substring(0, 2)}</AvatarFallback>
                          </Avatar>
                          <span className="font-bold text-sm">{match.awayTeam}</span>
                        </div>

                        {/* Saved indicator */}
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

                {/* Single save button */}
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
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
