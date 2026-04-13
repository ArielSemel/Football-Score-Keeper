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
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function ResultsTab() {
  const [selectedRoundId, setSelectedRoundId] = useState<string>("");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [scores, setScores] = useState<Record<number, { home: string, away: string }>>({});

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
    const initial: Record<number, { home: string, away: string }> = {};
    matches.forEach(m => {
      initial[m.id] = {
        home: m.homeScore != null ? m.homeScore.toString() : "",
        away: m.awayScore != null ? m.awayScore.toString() : ""
      };
    });
    setScores(initial);
  }, [matches]);

  const handleSaveResult = (matchId: number) => {
    const homeVal = scores[matchId]?.home;
    const awayVal = scores[matchId]?.away;
    
    if (homeVal === "" || homeVal === undefined || awayVal === "" || awayVal === undefined) {
      toast({ title: "שגיאה", description: "יש למלא את שתי התוצאות", variant: "destructive" });
      return;
    }
    
    const homeScore = parseInt(homeVal);
    const awayScore = parseInt(awayVal);
    
    if (isNaN(homeScore) || isNaN(awayScore) || homeScore < 0 || awayScore < 0) {
      toast({ title: "שגיאה", description: "תוצאה לא תקינה", variant: "destructive" });
      return;
    }

    setResultMutation.mutate({ 
      matchId,
      data: { homeScore, awayScore } 
    }, {
      onSuccess: () => {
        toast({ title: "תוצאה נשמרה", description: "התוצאה נשמרה והניקוד חושב מחדש בהצלחה" });
        queryClient.invalidateQueries({ queryKey: getAdminGetMatchesQueryKey(roundIdNum) });
        queryClient.invalidateQueries({ queryKey: getAdminGetRoundsQueryKey() });
      },
      onError: () => {
        toast({ title: "שגיאה", description: "לא ניתן לשמור תוצאה", variant: "destructive" });
      }
    });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>הזנת תוצאות אמת</CardTitle>
          <CardDescription>הזנת תוצאה תחשב אוטומטית את הנקודות למשתמשים</CardDescription>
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
                  מחזור {r.number} {r.status === "FINISHED" ? "(הסתיים)" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {selectedRoundId && (
        <Card>
          <CardHeader>
            <CardTitle>משחקים במחזור {rounds?.find(r => r.id.toString() === selectedRoundId)?.number}</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingMatches ? (
              <div className="text-center p-4">טוען משחקים...</div>
            ) : !matches?.length ? (
              <div className="text-center p-4 text-muted-foreground border border-dashed rounded-lg">אין משחקים במחזור זה</div>
            ) : (
              <div className="space-y-4">
                {matches.map(match => (
                  <div key={match.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border rounded-lg bg-card gap-4">
                    <div className="flex items-center justify-center gap-4 flex-1">
                      <div className="flex flex-col items-center gap-1 w-24">
                        <Avatar className="w-10 h-10 border shadow-sm">
                          <AvatarImage src={match.homeLogoUrl || undefined} />
                          <AvatarFallback>{match.homeTeam.substring(0, 2)}</AvatarFallback>
                        </Avatar>
                        <span className="font-bold text-sm text-center">{match.homeTeam}</span>
                      </div>
                      
                      <div className="flex items-center gap-2" dir="ltr">
                        <Input 
                          type="number"
                          min={0}
                          className="w-14 text-center font-bold text-lg"
                          placeholder="-"
                          value={scores[match.id]?.home ?? ""}
                          onChange={(e) => setScores(s => ({ ...s, [match.id]: { ...s[match.id], home: e.target.value } }))}
                        />
                        <span className="font-bold text-muted-foreground">-</span>
                        <Input 
                          type="number"
                          min={0}
                          className="w-14 text-center font-bold text-lg"
                          placeholder="-"
                          value={scores[match.id]?.away ?? ""}
                          onChange={(e) => setScores(s => ({ ...s, [match.id]: { ...s[match.id], away: e.target.value } }))}
                        />
                      </div>
                      
                      <div className="flex flex-col items-center gap-1 w-24">
                        <Avatar className="w-10 h-10 border shadow-sm">
                          <AvatarImage src={match.awayLogoUrl || undefined} />
                          <AvatarFallback>{match.awayTeam.substring(0, 2)}</AvatarFallback>
                        </Avatar>
                        <span className="font-bold text-sm text-center">{match.awayTeam}</span>
                      </div>
                    </div>
                    
                    <div className="flex sm:flex-col justify-center gap-2 border-t sm:border-t-0 sm:border-r pt-3 sm:pt-0 sm:pr-4 border-border shrink-0">
                      <Button 
                        onClick={() => handleSaveResult(match.id)}
                        disabled={setResultMutation.isPending}
                        size="sm"
                      >
                        {setResultMutation.isPending ? "שומר..." : "שמור תוצאה"}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
