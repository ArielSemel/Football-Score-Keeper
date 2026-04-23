import { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

function getAdminToken() {
  return sessionStorage.getItem("admin_auth_token") ?? localStorage.getItem("auth_token");
}

type RoundSummary = { id: number; number: number; status: string };
type Match = { id: number; homeTeam: string; awayTeam: string; homeScore: number | null; awayScore: number | null };
type UserPredictions = {
  userId: number;
  username: string;
  predictions: {
    matchId: number;
    homeTeam: string;
    awayTeam: string;
    homeScore: number | null;
    awayScore: number | null;
    predictedHome: number | null;
    predictedAway: number | null;
  }[];
};
type PredictionsData = { matches: Match[]; users: UserPredictions[] };

function scorePrediction(pred: UserPredictions["predictions"][0]): "exact" | "direction" | "wrong" | "none" {
  if (pred.predictedHome === null) return "none";
  if (pred.homeScore === null) return "none";
  if (pred.predictedHome === pred.homeScore && pred.predictedAway === pred.awayScore) return "exact";
  const predWin = pred.predictedHome > pred.predictedAway! ? "home" : pred.predictedHome < pred.predictedAway! ? "away" : "draw";
  const actWin = pred.homeScore > pred.awayScore! ? "home" : pred.homeScore < pred.awayScore! ? "away" : "draw";
  if (predWin === actWin) return "direction";
  return "wrong";
}

const SCORE_STYLE: Record<string, string> = {
  exact: "bg-green-100 text-green-800 border border-green-300 font-bold",
  direction: "bg-amber-100 text-amber-800 border border-amber-300",
  wrong: "bg-red-100 text-red-700 border border-red-200",
  none: "bg-muted text-muted-foreground border border-muted-foreground/20",
};

function CellContent({ pred }: { pred: UserPredictions["predictions"][0] }) {
  if (pred.predictedHome === null) {
    return <span className={`text-xs px-1 py-0.5 rounded ${SCORE_STYLE.none}`}>—</span>;
  }
  const result = scorePrediction(pred);
  return (
    <span className={`text-xs px-1.5 py-0.5 rounded font-mono ${SCORE_STYLE[result]}`} dir="ltr">
      {pred.predictedAway}-{pred.predictedHome}
    </span>
  );
}

export default function PredictionsTab() {
  const [selectedRoundId, setSelectedRoundId] = useState<number | null>(null);
  const token = getAdminToken();
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (selectedRoundId !== null) {
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [selectedRoundId]);

  const { data: rounds } = useQuery<RoundSummary[]>({
    queryKey: ["admin-rounds-list"],
    queryFn: async () => {
      const res = await fetch("/api/admin/rounds", { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error("Failed to fetch rounds");
      return res.json();
    }
  });

  const { data: predData, isLoading } = useQuery<PredictionsData>({
    queryKey: ["admin-round-predictions", selectedRoundId],
    queryFn: async () => {
      const res = await fetch(`/api/admin/rounds/${selectedRoundId}/predictions`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("Failed to fetch predictions");
      return res.json();
    },
    enabled: selectedRoundId !== null,
  });

  const statusLabel = (s: string) => s === "OPEN" ? "פתוח" : s === "LOCKED" ? "נעול" : "הסתיים";
  const statusVariant = (s: string): "default" | "secondary" | "destructive" | "outline" =>
    s === "OPEN" ? "default" : s === "LOCKED" ? "secondary" : "outline";

  return (
    <Card>
      <CardHeader>
        <CardTitle>ניחושים לפי מחזור</CardTitle>
        <CardDescription>צפה בניחושים של כל המשתתפים לכל משחק במחזור שנבחר</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div ref={topRef} />
        <div className="flex items-center gap-3">
          <Select
            value={selectedRoundId?.toString() ?? ""}
            onValueChange={v => setSelectedRoundId(Number(v))}
          >
            <SelectTrigger className="w-48" dir="rtl">
              <SelectValue placeholder="בחר מחזור" />
            </SelectTrigger>
            <SelectContent dir="rtl">
              {(rounds ?? []).map(r => (
                <SelectItem key={r.id} value={r.id.toString()}>
                  מחזור {r.number} — {statusLabel(r.status)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {selectedRoundId && rounds && (
            <Badge variant={statusVariant(rounds.find(r => r.id === selectedRoundId)?.status ?? "")}>
              {statusLabel(rounds.find(r => r.id === selectedRoundId)?.status ?? "")}
            </Badge>
          )}
        </div>

        {!selectedRoundId && (
          <div className="text-center py-12 text-muted-foreground border border-dashed rounded-lg">
            בחר מחזור לצפייה בניחושים
          </div>
        )}

        {isLoading && (
          <div className="text-center py-8 text-muted-foreground">טוען...</div>
        )}

        {predData && !isLoading && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b bg-muted/40">
                  <th className="text-right py-2 px-3 font-semibold text-muted-foreground sticky right-0 bg-muted/40 min-w-[100px]">משתמש</th>
                  {predData.matches.map(m => (
                    <th key={m.id} className="text-center py-2 px-2 font-medium text-xs min-w-[90px]">
                      <div className="text-foreground">{m.homeTeam}</div>
                      <div className="text-muted-foreground">נגד</div>
                      <div className="text-foreground">{m.awayTeam}</div>
                      {m.homeScore !== null && (
                        <div className="mt-1 space-y-0.5">
                          <div className="text-[9px] text-muted-foreground font-medium">תוצאה</div>
                          <div className="font-black text-primary text-sm" dir="ltr">{m.awayScore}-{m.homeScore}</div>
                        </div>
                      )}
                    </th>
                  ))}
                  <th className="text-center py-2 px-3 font-semibold text-muted-foreground min-w-[60px]">נק'</th>
                </tr>
              </thead>
              <tbody>
                {predData.users.map(u => {
                  const totalPts = u.predictions.reduce((acc, p) => {
                    const r = scorePrediction(p);
                    return acc + (r === "exact" ? 3 : r === "direction" ? 1 : 0);
                  }, 0);
                  const hasAny = u.predictions.some(p => p.predictedHome !== null);
                  return (
                    <tr key={u.userId} className="border-b hover:bg-muted/20 transition-colors">
                      <td className="py-2 px-3 font-medium sticky right-0 bg-background">{u.username}</td>
                      {u.predictions.map(pred => (
                        <td key={pred.matchId} className="py-2 px-2 text-center">
                          <CellContent pred={pred} />
                        </td>
                      ))}
                      <td className="py-2 px-3 text-center">
                        {hasAny ? (
                          <span className="font-bold text-primary">{totalPts}</span>
                        ) : (
                          <span className="text-muted-foreground text-xs">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {predData.users.length === 0 && (
                  <tr>
                    <td colSpan={predData.matches.length + 2} className="text-center py-8 text-muted-foreground">
                      אין משתמשים רשומים
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
