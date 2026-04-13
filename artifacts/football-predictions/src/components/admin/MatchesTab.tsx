import { useState } from "react";
import { 
  useAdminGetRounds, 
  getAdminGetRoundsQueryKey,
  useAdminGetMatches,
  getAdminGetMatchesQueryKey,
  useAdminCreateMatch,
  useAdminDeleteMatch
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Trash2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function MatchesTab() {
  const [selectedRoundId, setSelectedRoundId] = useState<string>("");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [formData, setFormData] = useState({
    homeTeam: "",
    awayTeam: "",
    homeLogoUrl: "",
    awayLogoUrl: "",
    matchDate: ""
  });

  const { data: rounds } = useAdminGetRounds({
    query: { queryKey: getAdminGetRoundsQueryKey() }
  });

  const { data: matches, isLoading: isLoadingMatches } = useAdminGetMatches(
    parseInt(selectedRoundId),
    {
      query: { 
        queryKey: getAdminGetMatchesQueryKey(parseInt(selectedRoundId)),
        enabled: !!selectedRoundId
      }
    }
  );

  const createMatchMutation = useAdminCreateMatch(parseInt(selectedRoundId));
  const deleteMatchMutation = useAdminDeleteMatch(parseInt(selectedRoundId));

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoundId) return;
    
    createMatchMutation.mutate({ 
      data: {
        homeTeam: formData.homeTeam,
        awayTeam: formData.awayTeam,
        homeLogoUrl: formData.homeLogoUrl || null,
        awayLogoUrl: formData.awayLogoUrl || null,
        matchDate: formData.matchDate ? new Date(formData.matchDate).toISOString() : null
      } 
    }, {
      onSuccess: () => {
        toast({ title: "משחק נוצר", description: "המשחק נוסף בהצלחה למחזור" });
        setFormData({ homeTeam: "", awayTeam: "", homeLogoUrl: "", awayLogoUrl: "", matchDate: "" });
        queryClient.invalidateQueries({ queryKey: getAdminGetMatchesQueryKey(parseInt(selectedRoundId)) });
      }
    });
  };

  const handleDelete = (matchId: number) => {
    if (!window.confirm("למחוק משחק זה?")) return;
    
    deleteMatchMutation.mutate({ id: matchId }, {
      onSuccess: () => {
        toast({ title: "משחק נמחק", description: "המשחק נמחק בהצלחה" });
        queryClient.invalidateQueries({ queryKey: getAdminGetMatchesQueryKey(parseInt(selectedRoundId)) });
      }
    });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>בחר מחזור</CardTitle>
        </CardHeader>
        <CardContent>
          <Select value={selectedRoundId} onValueChange={setSelectedRoundId}>
            <SelectTrigger className="max-w-xs">
              <SelectValue placeholder="בחר מחזור מתוך הרשימה" />
            </SelectTrigger>
            <SelectContent dir="rtl">
              {rounds?.map(r => (
                <SelectItem key={r.id} value={r.id.toString()}>מחזור {r.number}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {selectedRoundId && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>הוספת משחק חדש</CardTitle>
              <CardDescription>מחזור נבחר: {rounds?.find(r => r.id.toString() === selectedRoundId)?.number}</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">קבוצה ביתית *</label>
                    <Input 
                      required
                      placeholder="שם הקבוצה" 
                      value={formData.homeTeam}
                      onChange={e => setFormData({...formData, homeTeam: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">קבוצת חוץ *</label>
                    <Input 
                      required
                      placeholder="שם הקבוצה" 
                      value={formData.awayTeam}
                      onChange={e => setFormData({...formData, awayTeam: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">לוגו בית (אופציונלי)</label>
                    <Input 
                      placeholder="URL לתמונה" 
                      value={formData.homeLogoUrl}
                      onChange={e => setFormData({...formData, homeLogoUrl: e.target.value})}
                      dir="ltr"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">לוגו חוץ (אופציונלי)</label>
                    <Input 
                      placeholder="URL לתמונה" 
                      value={formData.awayLogoUrl}
                      onChange={e => setFormData({...formData, awayLogoUrl: e.target.value})}
                      dir="ltr"
                    />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <label className="text-sm font-medium">מועד המשחק (אופציונלי)</label>
                    <Input 
                      type="datetime-local" 
                      value={formData.matchDate}
                      onChange={e => setFormData({...formData, matchDate: e.target.value})}
                      dir="ltr"
                    />
                  </div>
                </div>
                <Button type="submit" disabled={createMatchMutation.isPending || !formData.homeTeam || !formData.awayTeam}>
                  {createMatchMutation.isPending ? "שומר..." : "הוסף משחק"}
                </Button>
              </form>
            </CardContent>
          </Card>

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
                <div className="space-y-3">
                  {matches.map(match => (
                    <div key={match.id} className="flex items-center justify-between p-3 border rounded-lg bg-card">
                      <div className="flex items-center gap-4 flex-1">
                        <div className="flex items-center gap-2 flex-1 justify-end">
                          <span className="font-bold">{match.homeTeam}</span>
                          <Avatar className="w-8 h-8">
                            <AvatarImage src={match.homeLogoUrl || undefined} />
                            <AvatarFallback>{match.homeTeam.substring(0, 2)}</AvatarFallback>
                          </Avatar>
                        </div>
                        <div className="px-3 text-muted-foreground font-bold">VS</div>
                        <div className="flex items-center gap-2 flex-1 justify-start">
                          <Avatar className="w-8 h-8">
                            <AvatarImage src={match.awayLogoUrl || undefined} />
                            <AvatarFallback>{match.awayTeam.substring(0, 2)}</AvatarFallback>
                          </Avatar>
                          <span className="font-bold">{match.awayTeam}</span>
                        </div>
                      </div>
                      
                      <div className="mr-4 pl-2 border-r border-border flex items-center justify-center">
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(match.id)} className="text-destructive hover:bg-destructive/10 hover:text-destructive h-8 w-8">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
