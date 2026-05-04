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

type EditRow = AdminStandingsRow & { _key: string };

const emptyRow = (): EditRow => ({
  _key: Math.random().toString(36).slice(2),
  teamName: "",
  played: 0,
  won: 0,
  drawn: 0,
  lost: 0,
  goalDifference: 0,
  points: 0,
});

function toEditRows(rows: AdminStandingsRow[]): EditRow[] {
  return rows.map((r) => ({ ...r, _key: Math.random().toString(36).slice(2) }));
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
      setUpper(toEditRows(data.upper));
      setLower(toEditRows(data.lower));
    }
  }, [data]);

  const handleSave = () => {
    const toRow = ({ teamName, played, won, drawn, lost, goalDifference, points }: EditRow): AdminStandingsRow => ({
      teamName,
      played,
      won,
      drawn,
      lost,
      goalDifference,
      points,
    });
    updateMutation.mutate(
      { data: { upper: upper.map(toRow), lower: lower.map(toRow) } },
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

      <GroupEditor
        title="פלייאוף עליון"
        accentColor="emerald"
        rows={upper}
        onChange={setUpper}
      />
      <GroupEditor
        title="פלייאוף תחתון"
        accentColor="rose"
        rows={lower}
        onChange={setLower}
      />
    </div>
  );
}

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

  const NUMERIC_FIELDS: Array<keyof AdminStandingsRow> = ["played", "won", "drawn", "lost", "goalDifference", "points"];

  const update = (key: string, field: keyof AdminStandingsRow, value: string) => {
    const parsed: string | number = NUMERIC_FIELDS.includes(field)
      ? (parseInt(value, 10) || 0)
      : value;
    onChange(rows.map((r) => (r._key === key ? { ...r, [field]: parsed } : r)));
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
                <th className="text-center py-2 px-1 w-20 font-semibold text-muted-foreground">מש'</th>
                <th className="text-center py-2 px-1 w-20 font-semibold text-muted-foreground">ניצ'</th>
                <th className="text-center py-2 px-1 w-20 font-semibold text-muted-foreground">תיקו</th>
                <th className="text-center py-2 px-1 w-20 font-semibold text-muted-foreground">הפס'</th>
                <th className="text-center py-2 px-1 w-20 font-semibold text-muted-foreground">הפרש</th>
                <th className="text-center py-2 px-1 w-20 font-semibold text-muted-foreground">נק'</th>
                <th className="text-center py-2 px-1 w-20 font-semibold text-muted-foreground" title="הזזת שורה מעלה/מטה">↕ הזזה</th>
                <th className="w-8"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr key={row._key} className={idx % 2 === 0 ? "bg-white" : "bg-muted/10"}>
                  <td className="text-center px-1 py-1 text-muted-foreground font-medium">{idx + 1}</td>
                  <td className="px-2 py-1">
                    <Input
                      value={row.teamName}
                      onChange={(e) => update(row._key, "teamName", e.target.value)}
                      placeholder="שם קבוצה"
                      className="h-9 text-sm min-w-[120px]"
                    />
                  </td>
                  {(["played", "won", "drawn", "lost", "goalDifference", "points"] as const).map((field) => (
                    <td key={field} className="px-1 py-1">
                      <Input
                        type="number"
                        value={row[field]}
                        onChange={(e) => update(row._key, field, e.target.value)}
                        onFocus={(e) => e.target.select()}
                        className="h-9 text-sm text-center w-full px-2 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                    </td>
                  ))}
                  <td className="px-1 py-1">
                    <div className="flex items-center justify-center gap-0.5">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => moveUp(idx)}
                        disabled={idx === 0}
                      >
                        <ChevronUp className="w-3 h-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => moveDown(idx)}
                        disabled={idx === rows.length - 1}
                      >
                        <ChevronDown className="w-3 h-3" />
                      </Button>
                    </div>
                  </td>
                  <td className="px-1 py-1 text-center">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-destructive hover:text-destructive"
                      onClick={() => remove(row._key)}
                    >
                      <Trash2 className="w-3 h-3" />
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
