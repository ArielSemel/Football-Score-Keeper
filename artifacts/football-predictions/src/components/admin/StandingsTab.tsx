import { useState, useEffect } from "react";
import {
  useAdminGetStandings,
  useAdminUpdateStandings,
  getAdminGetStandingsQueryKey,
} from "@workspace/api-client-react";
import type { AdminStandingsRow } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, ChevronUp, ChevronDown, Save, Loader2, Trophy } from "lucide-react";

type NumericField = "played" | "won" | "drawn" | "lost" | "goalDifference" | "points";

type EditRow = {
  _key: string;
  teamName: string;
  played: string;
  won: string;
  drawn: string;
  lost: string;
  goalDifference: string;
  points: string;
};

const emptyRow = (): EditRow => ({
  _key: Math.random().toString(36).slice(2),
  teamName: "",
  played: "0",
  won: "0",
  drawn: "0",
  lost: "0",
  goalDifference: "0",
  points: "0",
});

function toEditRow(r: AdminStandingsRow): EditRow {
  return {
    _key: Math.random().toString(36).slice(2),
    teamName: r.teamName,
    played: String(r.played),
    won: String(r.won),
    drawn: String(r.drawn),
    lost: String(r.lost),
    goalDifference: String(r.goalDifference),
    points: String(r.points),
  };
}

function toApiRow(r: EditRow): AdminStandingsRow {
  const num = (v: string) => parseInt(v, 10) || 0;
  return {
    teamName: r.teamName,
    played: num(r.played),
    won: num(r.won),
    drawn: num(r.drawn),
    lost: num(r.lost),
    goalDifference: num(r.goalDifference),
    points: num(r.points),
  };
}

export default function StandingsTab() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useAdminGetStandings({
    query: { queryKey: getAdminGetStandingsQueryKey(), staleTime: 0 },
  });
  const updateMutation = useAdminUpdateStandings();

  const [upper, setUpper] = useState<EditRow[]>([]);
  const [lower, setLower] = useState<EditRow[]>([]);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (data) {
      setUpper(data.upper.map(toEditRow));
      setLower(data.lower.map(toEditRow));
    }
  }, [data]);

  const handleSave = () => {
    updateMutation.mutate(
      { data: { upper: upper.map(toApiRow), lower: lower.map(toApiRow) } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getAdminGetStandingsQueryKey() });
          setSaved(true);
          setTimeout(() => setSaved(false), 2500);
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">עריכת טבלת ליגה</h2>
          <p className="text-sm text-muted-foreground">הזן את הנתונים ידנית ולחץ שמור</p>
        </div>
        <Button
          onClick={handleSave}
          disabled={updateMutation.isPending}
          className="gap-2"
        >
          {updateMutation.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          {saved ? "נשמר!" : "שמור טבלה"}
        </Button>
      </div>

      <GroupEditor title="פלייאוף עליון" accentColor="emerald" rows={upper} onChange={setUpper} />
      <GroupEditor title="פלייאוף תחתון" accentColor="rose" rows={lower} onChange={setLower} />
    </div>
  );
}

const NUMERIC_FIELDS: NumericField[] = ["played", "won", "drawn", "lost", "goalDifference", "points"];
const FIELD_LABELS: Record<NumericField, string> = {
  played: "מש'",
  won: "ניצ'",
  drawn: "תיקו",
  lost: "הפס'",
  goalDifference: "הפרש",
  points: "נק'",
};

function GroupEditor({
  title,
  accentColor,
  rows,
  onChange,
}: {
  title: string;
  accentColor: "emerald" | "rose";
  rows: EditRow[];
  onChange: (rows: EditRow[]) => void;
}) {
  const headerClass = accentColor === "emerald" ? "text-emerald-700" : "text-rose-700";

  const updateField = (key: string, field: keyof EditRow, value: string) => {
    onChange(rows.map((r) => (r._key === key ? { ...r, [field]: value } : r)));
  };

  const moveUp = (idx: number) => {
    if (idx === 0) return;
    const next = [...rows];
    [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
    onChange(next);
  };

  const moveDown = (idx: number) => {
    if (idx === rows.length - 1) return;
    const next = [...rows];
    [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
    onChange(next);
  };

  const remove = (key: string) => onChange(rows.filter((r) => r._key !== key));
  const add = () => onChange([...rows, emptyRow()]);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className={`flex items-center gap-2 text-base ${headerClass}`}>
          <Trophy className="w-4 h-4" />
          {title}
          <Badge variant="outline" className="mr-auto font-normal text-xs">
            {rows.length} קבוצות
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-muted/40 text-[10px]">
                <th className="text-center py-2 px-1 w-8 font-semibold text-muted-foreground">#</th>
                <th className="text-right py-2 px-2 font-semibold text-muted-foreground min-w-[130px]">שם קבוצה</th>
                {NUMERIC_FIELDS.map((f) => (
                  <th key={f} className="text-center py-2 px-1 w-20 font-semibold text-muted-foreground">
                    {FIELD_LABELS[f]}
                  </th>
                ))}
                <th className="text-center py-2 px-1 w-20 font-semibold text-muted-foreground" title="הזזת שורה מעלה/מטה">↕ הזזה</th>
                <th className="w-8"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr key={row._key} className={idx % 2 === 0 ? "bg-white" : "bg-muted/10"}>
                  <td className="text-center px-1 py-1.5 text-muted-foreground font-medium">{idx + 1}</td>
                  <td className="px-2 py-1.5">
                    <Input
                      value={row.teamName}
                      onChange={(e) => updateField(row._key, "teamName", e.target.value)}
                      placeholder="שם קבוצה"
                      className="h-9 text-sm min-w-[120px]"
                    />
                  </td>
                  {NUMERIC_FIELDS.map((field) => (
                    <td key={field} className="px-1 py-1.5">
                      <Input
                        inputMode="numeric"
                        value={row[field]}
                        onChange={(e) => updateField(row._key, field, e.target.value)}
                        onFocus={(e) => e.target.select()}
                        onBlur={(e) => {
                          const num = parseInt(e.target.value, 10);
                          updateField(row._key, field, isNaN(num) ? "0" : String(num));
                        }}
                        className="h-9 text-sm text-center w-full px-2"
                      />
                    </td>
                  ))}
                  <td className="px-1 py-1.5">
                    <div className="flex items-center justify-center gap-0.5">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => moveUp(idx)}
                        disabled={idx === 0}
                      >
                        <ChevronUp className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => moveDown(idx)}
                        disabled={idx === rows.length - 1}
                      >
                        <ChevronDown className="w-4 h-4" />
                      </Button>
                    </div>
                  </td>
                  <td className="px-1 py-1.5 text-center">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:text-destructive"
                      onClick={() => remove(row._key)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={10} className="text-center py-6 text-muted-foreground text-xs">
                    אין קבוצות — לחץ "הוסף קבוצה"
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="p-3 border-t">
          <Button variant="outline" size="sm" onClick={add} className="gap-1.5 text-xs">
            <Plus className="w-3 h-3" />
            הוסף קבוצה
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
