import { useState } from "react";
import { 
  useAdminGetRounds, 
  getAdminGetRoundsQueryKey,
  useAdminGetMatches,
  getAdminGetMatchesQueryKey,
  getGetCurrentRoundQueryKey,
  useAdminCreateMatch,
  useAdminDeleteMatch,
  useAdminUpdateMatch,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Send, Pencil, X, Check } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const MATCHES_PER_ROUND = 7;

const emptyMatch = () => ({
  homeTeam: "",
  awayTeam: "",
  homeLogoUrl: "",
  awayLogoUrl: "",
  matchDate: ""
});

type EditForm = {
  homeTeam: string;
  awayTeam: string;
  homeLogoUrl: string;
  awayLogoUrl: string;
  matchDate: string;
};

export default function MatchesTab() {
  const [selectedRoundId, setSelectedRoundId] = useState<string>("");
  const [matchForms, setMatchForms] = useState(
    Array.from({ length: MATCHES_PER_ROUND }, emptyMatch)
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingMatchId, setEditingMatchId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<EditForm>(emptyMatch());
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
        enabled: !!selectedRoundId && !isNaN(roundIdNum)
      }
    }
  );

  const createMatchMutation = useAdminCreateMatch();
  const deleteMatchMutation = useAdminDeleteMatch();
  const updateMatchMutation = useAdminUpdateMatch();

  const updateForm = (index: number, field: string, value: string) => {
    setMatchForms(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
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
      setMatchForms(Array.from({ length: MATCHES_PER_ROUND }, emptyMatch));
      queryClient.invalidateQueries({ queryKey: getAdminGetMatchesQueryKey(roundIdNum) });
      queryClient.invalidateQueries({ queryKey: getGetCurrentRoundQueryKey() });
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
        queryClient.invalidateQueries({ queryKey: getGetCurrentRoundQueryKey() });
      },
      onError: () => {
        toast({ title: "שגיאה", description: "לא ניתן למחוק משחק", variant: "destructive" });
      }
    });
  };

  const startEdit = (match: { id: number; homeTeam: string; awayTeam: string; homeLogoUrl: string | null; awayLogoUrl: string | null; matchDate: string | null }) => {
    setEditingMatchId(match.id);
    setEditForm({
      homeTeam: match.homeTeam,
      awayTeam: match.awayTeam,
      homeLogoUrl: match.homeLogoUrl ?? "",
      awayLogoUrl: match.awayLogoUrl ?? "",
      matchDate: match.matchDate ?? "",
    });
  };

  const cancelEdit = () => {
    setEditingMatchId(null);
    setEditForm(emptyMatch());
  };

  const handleSaveEdit = (matchId: number) => {
    updateMatchMutation.mutate({
      matchId,
      data: {
        homeTeam: editForm.homeTeam.trim() || undefined,
        awayTeam: editForm.awayTeam.trim() || undefined,
        homeLogoUrl: editForm.homeLogoUrl.trim() || null,
        awayLogoUrl: editForm.awayLogoUrl.trim() || null,
        matchDate: editForm.matchDate || null,
      }
    }, {
      onSuccess: () => {
        toast({ title: "משחק עודכן", description: "פרטי המשחק עודכנו בהצלחה" });
        setEditingMatchId(null);
        queryClient.invalidateQueries({ queryKey: getAdminGetMatchesQueryKey(roundIdNum) });
        queryClient.invalidateQueries({ queryKey: getGetCurrentRoundQueryKey() });
      },
      onError: () => {
        toast({ title: "שגיאה", description: "לא ניתן לעדכן משחק", variant: "destructive" });
      }
    });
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
            onValueChange={(val) => {
              setSelectedRoundId(val);
              setMatchForms(Array.from({ length: MATCHES_PER_ROUND }, emptyMatch));
              setEditingMatchId(null);
            }}
          >
            <SelectTrigger className="max-w-xs">
              <SelectValue placeholder="בחר מחזור מתוך הרשימה" />
            </SelectTrigger>
            <SelectContent dir="rtl" position="popper" className="max-h-64 overflow-y-auto">
              {rounds?.map(r => (
                <SelectItem key={r.id} value={r.id.toString()}>
                  מחזור {r.number}{r.isGolden ? " ✨" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {selectedRoundId && (
        <>
          {/* Existing matches list */}
          <Card>
            <CardHeader>
              <CardTitle>
                משחקים קיימים במחזור {rounds?.find(r => r.id.toString() === selectedRoundId)?.number}
                {matches?.length ? ` (${matches.length})` : ""}
              </CardTitle>
              <CardDescription>לחץ על ✏️ לעריכת פרטי המשחק. הסדר מחושב לפי תאריך ושעה.</CardDescription>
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
                  {matches.map((match, idx) => (
                    <div key={match.id} className="border rounded-lg bg-card overflow-hidden">
                      {/* Match row */}
                      <div className="flex items-center p-3 gap-2">
                        <span className="text-xs text-muted-foreground w-5 shrink-0">{idx + 1}.</span>

                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          {/* Home team */}
                          <div className="flex items-center gap-1.5 flex-1 justify-end min-w-0">
                            <span className="font-bold text-sm truncate">{match.homeTeam}</span>
                            <Avatar className="w-7 h-7 shrink-0">
                              <AvatarImage src={match.homeLogoUrl || undefined} />
                              <AvatarFallback className="text-xs">{match.homeTeam.substring(0, 2)}</AvatarFallback>
                            </Avatar>
                          </div>

                          <span className="text-muted-foreground font-bold text-xs px-1 shrink-0">נגד</span>

                          {/* Away team */}
                          <div className="flex items-center gap-1.5 flex-1 justify-start min-w-0">
                            <Avatar className="w-7 h-7 shrink-0">
                              <AvatarImage src={match.awayLogoUrl || undefined} />
                              <AvatarFallback className="text-xs">{match.awayTeam.substring(0, 2)}</AvatarFallback>
                            </Avatar>
                            <span className="font-bold text-sm truncate">{match.awayTeam}</span>
                          </div>
                        </div>

                        {/* Date */}
                        {match.matchDate && (
                          <div className="text-xs text-muted-foreground hidden md:block shrink-0">
                            {new Date(match.matchDate).toLocaleString("he-IL", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                          </div>
                        )}

                        {/* Actions */}
                        <div className="flex gap-1 shrink-0">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => editingMatchId === match.id ? cancelEdit() : startEdit(match)}
                            className={`h-8 w-8 ${editingMatchId === match.id ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-primary hover:bg-primary/10"}`}
                          >
                            {editingMatchId === match.id ? <X className="w-4 h-4" /> : <Pencil className="w-4 h-4" />}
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

                      {/* Edit panel */}
                      {editingMatchId === match.id && (
                        <div className="border-t bg-muted/30 p-4 space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="text-xs font-medium text-muted-foreground block mb-1">קבוצה ביתית</label>
                              <Input
                                value={editForm.homeTeam}
                                onChange={e => setEditForm(f => ({ ...f, homeTeam: e.target.value }))}
                                placeholder="שם הקבוצה"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-medium text-muted-foreground block mb-1">קבוצת חוץ</label>
                              <Input
                                value={editForm.awayTeam}
                                onChange={e => setEditForm(f => ({ ...f, awayTeam: e.target.value }))}
                                placeholder="שם הקבוצה"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-medium text-muted-foreground block mb-1">לוגו בית (URL)</label>
                              <Input
                                value={editForm.homeLogoUrl}
                                onChange={e => setEditForm(f => ({ ...f, homeLogoUrl: e.target.value }))}
                                placeholder="https://..."
                                dir="ltr"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-medium text-muted-foreground block mb-1">לוגו חוץ (URL)</label>
                              <Input
                                value={editForm.awayLogoUrl}
                                onChange={e => setEditForm(f => ({ ...f, awayLogoUrl: e.target.value }))}
                                placeholder="https://..."
                                dir="ltr"
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className="text-xs font-medium text-muted-foreground block mb-1">תאריך ושעת המשחק</label>
                              <Input
                                type="datetime-local"
                                value={editForm.matchDate}
                                onChange={e => setEditForm(f => ({ ...f, matchDate: e.target.value }))}
                                dir="ltr"
                              />
                            </div>
                          </div>
                          <div className="flex gap-2 pt-1">
                            <Button
                              size="sm"
                              onClick={() => handleSaveEdit(match.id)}
                              disabled={updateMatchMutation.isPending}
                              className="gap-1.5"
                            >
                              <Check className="w-3.5 h-3.5" />
                              {updateMatchMutation.isPending ? "שומר..." : "שמור"}
                            </Button>
                            <Button size="sm" variant="outline" onClick={cancelEdit}>
                              ביטול
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Add new matches form */}
          <Card>
            <CardHeader>
              <CardTitle>הוספת משחקים למחזור {rounds?.find(r => r.id.toString() === selectedRoundId)?.number}</CardTitle>
              <CardDescription>
                מלא את המשחקים ולחץ "שלח מחזור". שדות עם כוכבית (*) חובה.
              </CardDescription>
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
        </>
      )}
    </div>
  );
}
