import { useState, useEffect, useRef } from "react";
import { 
  useAdminGetRounds, 
  getAdminGetRoundsQueryKey,
  useAdminGetMatches,
  getAdminGetMatchesQueryKey,
  useAdminCreateMatch,
  useAdminDeleteMatch,
  useAdminSetMatchStatus,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Send, Lock, Unlock, Save, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const MATCHES_PER_ROUND = 7;

type MatchForm = {
  homeTeam: string;
  awayTeam: string;
  homeLogoUrl: string;
  awayLogoUrl: string;
  matchDate: string;
};

const emptyMatch = (): MatchForm => ({
  homeTeam: "",
  awayTeam: "",
  homeLogoUrl: "",
  awayLogoUrl: "",
  matchDate: ""
});

const emptyForms = (): MatchForm[] =>
  Array.from({ length: MATCHES_PER_ROUND }, emptyMatch);

const draftKey = (roundId: string) => `admin_match_draft_${roundId}`;

function saveDraft(roundId: string, forms: MatchForm[]) {
  try {
    localStorage.setItem(draftKey(roundId), JSON.stringify(forms));
  } catch {}
}

function loadDraft(roundId: string): MatchForm[] | null {
  try {
    const raw = localStorage.getItem(draftKey(roundId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MatchForm[];
    if (!Array.isArray(parsed)) return null;
    const hasContent = parsed.some(m => m.homeTeam.trim() || m.awayTeam.trim());
    return hasContent ? parsed : null;
  } catch {
    return null;
  }
}

function clearDraft(roundId: string) {
  try {
    localStorage.removeItem(draftKey(roundId));
  } catch {}
}

function hasDraft(roundId: string): boolean {
  return loadDraft(roundId) !== null;
}

export default function MatchesTab() {
  const [selectedRoundId, setSelectedRoundId] = useState<string>("");
  const [matchForms, setMatchForms] = useState<MatchForm[]>(emptyForms());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [draftExists, setDraftExists] = useState(false);
  const isInitialLoad = useRef(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: rounds } = useAdminGetRounds({
    query: { queryKey: getAdminGetRoundsQueryKey() }
  });

  const roundIdNum = selectedRoundId ? parseInt(selectedRoundId) : 0;

  const { data: matches, isLoading: isLoadingMatches } = useAdminGetMatches(
    roundIdNum,
    {
      query: {
        queryKey: getAdminGetMatchesQueryKey(roundIdNum),
        enabled: !!selectedRoundId && !isNaN(roundIdNum),
        refetchInterval: 15000,
      }
    }
  );

  const createMatchMutation = useAdminCreateMatch();
  const deleteMatchMutation = useAdminDeleteMatch();
  const setMatchStatusMutation = useAdminSetMatchStatus();

  const handleRoundChange = (val: string) => {
    setSelectedRoundId(val);
    const draft = loadDraft(val);
    if (draft) {
      const padded = [...draft];
      while (padded.length < MATCHES_PER_ROUND) padded.push(emptyMatch());
      isInitialLoad.current = true;
      setMatchForms(padded);
      setDraftExists(true);
    } else {
      isInitialLoad.current = true;
      setMatchForms(emptyForms());
      setDraftExists(false);
    }
  };

  useEffect(() => {
    if (!selectedRoundId) return;
    if (isInitialLoad.current) {
      isInitialLoad.current = false;
      return;
    }
    saveDraft(selectedRoundId, matchForms);
    const anyFilled = matchForms.some(m => m.homeTeam.trim() || m.awayTeam.trim());
    setDraftExists(anyFilled);
  }, [matchForms, selectedRoundId]);

  const updateForm = (index: number, field: string, value: string) => {
    setMatchForms(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleClearDraft = () => {
    if (!selectedRoundId) return;
    clearDraft(selectedRoundId);
    setMatchForms(emptyForms());
    setDraftExists(false);
  };

  const handleSubmitAll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoundId || !roundIdNum) return;

    const filledMatches = matchForms.filter(m => m.homeTeam.trim() && m.awayTeam.trim());
    if (filledMatches.length === 0) {
      toast({ title: "שגיאה", description: "יש למלא לפחות משחק אחד", variant: "destructive" });
      return;
    }

    setIsSubmitting(true);
    let successCount = 0;
    let failCount = 0;

    for (const match of filledMatches) {
      await new Promise<void>((resolve) => {
        createMatchMutation.mutate({
          roundId: roundIdNum,
          data: {
            homeTeam: match.homeTeam.trim(),
            awayTeam: match.awayTeam.trim(),
            homeLogoUrl: match.homeLogoUrl.trim() || null,
            awayLogoUrl: match.awayLogoUrl.trim() || null,
            matchDate: match.matchDate || null
          }
        }, {
          onSuccess: () => { successCount++; resolve(); },
          onError: () => { failCount++; resolve(); }
        });
      });
    }

    setIsSubmitting(false);

    if (successCount > 0) {
      toast({
        title: "המחזור נשמר",
        description: `${successCount} משחקים נוספו בהצלחה${failCount > 0 ? `, ${failCount} נכשלו` : ""}`
      });
      clearDraft(selectedRoundId);
      setMatchForms(emptyForms());
      setDraftExists(false);
      queryClient.invalidateQueries({ queryKey: getAdminGetMatchesQueryKey(roundIdNum) });
    } else {
      toast({ title: "שגיאה", description: "לא ניתן להוסיף משחקים", variant: "destructive" });
    }
  };

  const handleDelete = (matchId: number) => {
    if (!window.confirm("למחוק משחק זה?")) return;
    deleteMatchMutation.mutate({ matchId }, {
      onSuccess: () => {
        toast({ title: "משחק נמחק", description: "המשחק נמחק בהצלחה" });
        queryClient.invalidateQueries({ queryKey: getAdminGetMatchesQueryKey(roundIdNum) });
      },
      onError: () => {
        toast({ title: "שגיאה", description: "לא ניתן למחוק משחק", variant: "destructive" });
      }
    });
  };

  const handleToggleStatus = (matchId: number, currentStatus: string) => {
    const newStatus = currentStatus === "LOCKED" ? "OPEN" : "LOCKED";
    setMatchStatusMutation.mutate(
      { matchId, data: { matchStatus: newStatus as "OPEN" | "LOCKED" } },
      {
        onSuccess: () => {
          toast({
            title: newStatus === "LOCKED" ? "משחק ננעל" : "משחק נפתח",
            description: newStatus === "LOCKED" ? "הניחושים למשחק זה נעולים" : "הניחושים למשחק זה פתוחים"
          });
          queryClient.invalidateQueries({ queryKey: getAdminGetMatchesQueryKey(roundIdNum) });
          queryClient.invalidateQueries({ queryKey: getAdminGetRoundsQueryKey() });
        },
        onError: () => {
          toast({ title: "שגיאה", description: "לא ניתן לעדכן סטטוס משחק", variant: "destructive" });
        }
      }
    );
  };

  const filledCount = matchForms.filter(m => m.homeTeam.trim() && m.awayTeam.trim()).length;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>בחר מחזור</CardTitle>
        </CardHeader>
        <CardContent>
          <Select
            value={selectedRoundId}
            onValueChange={handleRoundChange}
          >
            <SelectTrigger className="max-w-xs">
              <SelectValue placeholder="בחר מחזור מתוך הרשימה" />
            </SelectTrigger>
            <SelectContent dir="rtl" position="popper" className="max-h-64 overflow-y-auto">
              {rounds?.map(r => (
                <SelectItem key={r.id} value={r.id.toString()}>
                  מחזור {r.number}{r.isGolden ? " ✨" : ""}
                  {hasDraft(r.id.toString()) ? " 📝" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {selectedRoundId && (
        <>
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle>הוספת 7 משחקים למחזור {rounds?.find(r => r.id.toString() === selectedRoundId)?.number}</CardTitle>
                  <CardDescription className="mt-1">
                    מלא את כל המשחקים ולחץ "שלח מחזור" כדי להוסיף את כולם בבת אחת.
                    שדות עם כוכבית (*) חובה. שאר השדות אופציונליים.
                  </CardDescription>
                </div>
                {draftExists && (
                  <div className="flex items-center gap-1.5 shrink-0 bg-amber-50 border border-amber-200 text-amber-700 text-xs font-medium px-2.5 py-1 rounded-full">
                    <Save className="w-3 h-3" />
                    <span>טיוטה שמורה</span>
                    <button
                      type="button"
                      onClick={handleClearDraft}
                      className="hover:text-amber-900 mr-0.5"
                      title="נקה טיוטה"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitAll} className="space-y-4">
                <div className="space-y-3">
                  {matchForms.map((match, i) => (
                    <div key={i} className="border rounded-lg p-4 bg-muted/30 space-y-3">
                      <div className="text-sm font-semibold text-muted-foreground">משחק {i + 1}</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-medium text-muted-foreground block mb-1">קבוצה ביתית *</label>
                          <Input
                            placeholder="שם הקבוצה"
                            value={match.homeTeam}
                            onChange={e => updateForm(i, "homeTeam", e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="text-xs font-medium text-muted-foreground block mb-1">קבוצת חוץ *</label>
                          <Input
                            placeholder="שם הקבוצה"
                            value={match.awayTeam}
                            onChange={e => updateForm(i, "awayTeam", e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="text-xs font-medium text-muted-foreground block mb-1">לוגו בית (URL)</label>
                          <Input
                            placeholder="https://..."
                            value={match.homeLogoUrl}
                            onChange={e => updateForm(i, "homeLogoUrl", e.target.value)}
                            dir="ltr"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-medium text-muted-foreground block mb-1">לוגו חוץ (URL)</label>
                          <Input
                            placeholder="https://..."
                            value={match.awayLogoUrl}
                            onChange={e => updateForm(i, "awayLogoUrl", e.target.value)}
                            dir="ltr"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-xs font-medium text-muted-foreground block mb-1">מועד המשחק</label>
                          <Input
                            type="datetime-local"
                            value={match.matchDate}
                            onChange={e => updateForm(i, "matchDate", e.target.value)}
                            dir="ltr"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-4 pt-2">
                  <Button
                    type="submit"
                    disabled={isSubmitting || filledCount === 0}
                    className="gap-2"
                  >
                    <Send className="w-4 h-4" />
                    {isSubmitting
                      ? "שולח משחקים..."
                      : `שלח מחזור (${filledCount} משחקים)`}
                  </Button>
                  {filledCount > 0 && filledCount < MATCHES_PER_ROUND && (
                    <span className="text-sm text-muted-foreground">
                      {MATCHES_PER_ROUND - filledCount} משחקים ריקים יתעלמו
                    </span>
                  )}
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>
                משחקים קיימים במחזור {rounds?.find(r => r.id.toString() === selectedRoundId)?.number}
                {matches?.length ? ` (${matches.length})` : ""}
              </CardTitle>
              <CardDescription>
                השתמש בכפתורי הנעילה לנעילה/פתיחה ידנית של כל משחק בנפרד.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingMatches ? (
                <div className="text-center p-4">טוען משחקים...</div>
              ) : !matches?.length ? (
                <div className="text-center p-4 text-muted-foreground border border-dashed rounded-lg">
                  אין משחקים עדיין במחזור זה
                </div>
              ) : (
                <div className="space-y-3">
                  {matches.map((match, idx) => {
                    const isLocked = match.matchStatus === "LOCKED";
                    return (
                      <div key={match.id} className={`flex items-center justify-between p-3 border rounded-lg ${isLocked ? "bg-amber-50 border-amber-200" : "bg-card"}`}>
                        <span className="text-xs text-muted-foreground w-6 shrink-0">{idx + 1}.</span>

                        <div className="flex items-center gap-3 flex-1">
                          <div className="flex items-center gap-2 flex-1 justify-end">
                            <span className="font-bold text-sm">{match.homeTeam}</span>
                            <Avatar className="w-7 h-7">
                              <AvatarImage src={match.homeLogoUrl || undefined} />
                              <AvatarFallback className="text-xs">{match.homeTeam.substring(0, 2)}</AvatarFallback>
                            </Avatar>
                          </div>
                          <div className="px-2 text-muted-foreground font-bold text-sm">נגד</div>
                          <div className="flex items-center gap-2 flex-1 justify-start">
                            <Avatar className="w-7 h-7">
                              <AvatarImage src={match.awayLogoUrl || undefined} />
                              <AvatarFallback className="text-xs">{match.awayTeam.substring(0, 2)}</AvatarFallback>
                            </Avatar>
                            <span className="font-bold text-sm">{match.awayTeam}</span>
                          </div>
                        </div>

                        {match.matchDate && (
                          <div className="text-xs text-muted-foreground mx-2 hidden md:block">
                            {new Date(match.matchDate).toLocaleString("he-IL")}
                          </div>
                        )}

                        <div className="flex items-center gap-1 shrink-0">
                          {isLocked && (
                            <span className="text-xs font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full hidden sm:block">נעול</span>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleToggleStatus(match.id, match.matchStatus)}
                            disabled={setMatchStatusMutation.isPending}
                            title={isLocked ? "פתח משחק" : "נעל משחק"}
                            className={`h-8 w-8 ${isLocked ? "text-amber-600 hover:bg-amber-100 hover:text-amber-700" : "text-muted-foreground hover:bg-muted"}`}
                          >
                            {isLocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(match.id)}
                            disabled={deleteMatchMutation.isPending}
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive h-8 w-8"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
