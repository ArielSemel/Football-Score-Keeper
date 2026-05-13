import { useState, useEffect, useRef } from "react";
import {
  useAdminGetStandings,
  useAdminUpdateStandings,
  getAdminGetStandingsQueryKey,
} from "@workspace/api-client-react";
import type { AdminStandingsRow } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, ChevronUp, ChevronDown, Save, Loader2, Trophy, DatabaseZap } from "lucide-react";

const getAdminToken = () => sessionStorage.getItem("admin_auth_token") ?? localStorage.getItem("auth_token");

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

const NUMERIC_FIELDS: NumericField[] = ["played", "won", "drawn", "lost", "goalDifference", "points"];

const FIELD_LABELS: Record<NumericField, string> = {
  played: "מש'",
  won: "ניצ'",
  drawn: "תיקו",
  lost: "הפס'",
  goalDifference: "הפרש",
  points: "נק'",
};

const emptyRow = (): EditRow => ({
  _key: Math.random().toString(36).slice(2),
  teamName: "",
  played: "",
  won: "",
  drawn: "",
  lost: "",
  goalDifference: "",
  points: "",
});

function toEditRow(r: AdminStandingsRow): EditRow {
  const fmt = (n: number) => (n === 0 ? "" : String(n));
  return {
    _key: Math.random().toString(36).slice(2),
    teamName: r.teamName,
    played: fmt(r.played),
    won: fmt(r.won),
    drawn: fmt(r.drawn),
    lost: fmt(r.lost),
    goalDifference: fmt(r.goalDifference),
    points: fmt(r.points),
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

const INPUT_CLS =
  "h-12 text-base text-center w-full px-1 rounded-md border border-input bg-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2";

export default function StandingsTab() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useAdminGetStandings({
    query: { queryKey: getAdminGetStandingsQueryKey(), staleTime: 0 },
  });
  const updateMutation = useAdminUpdateStandings();
  const [saved, setSaved] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedMsg, setSeedMsg] = useState("");

  const handleSeedFromDev = async () => {
    if (!confirm("פעולה זו תמחק ותחליף את כל נתוני הטבלה בנתוני ה-dev. להמשיך?")) return;
    setSeeding(true);
    setSeedMsg("");
    try {
      const res = await fetch("/api/admin/seed-standings", {
        method: "POST",
        headers: { Authorization: `Bearer ${getAdminToken()}` },
      });
      const json = await res.json();
      if (res.ok) {
        queryClient.invalidateQueries({ queryKey: getAdminGetStandingsQueryKey() });
        setSeedMsg(`✓ הוכנסו ${json.inserted} קבוצות בהצלחה`);
      } else {
        setSeedMsg("שגיאה: " + (json.error ?? res.status));
      }
    } catch {
      setSeedMsg("שגיאת רשת");
    } finally {
      setSeeding(false);
      setTimeout(() => setSeedMsg(""), 4000);
    }
  };

  const upperRef = useRef<EditRow[]>([]);
  const lowerRef = useRef<EditRow[]>([]);

  const handleSave = () => {
    updateMutation.mutate(
      { data: { upper: upperRef.current.map(toApiRow), lower: lowerRef.current.map(toApiRow) } },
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
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-bold">עריכת טבלת ליגה</h2>
          <p className="text-sm text-muted-foreground">הזן את הנתונים ידנית ולחץ שמור</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            onClick={handleSeedFromDev}
            disabled={seeding}
            className="gap-2 text-amber-700 border-amber-300 hover:bg-amber-50"
          >
            {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <DatabaseZap className="w-4 h-4" />}
            טען נתוני dev
          </Button>
          {seedMsg && <span className="text-sm font-medium text-emerald-700">{seedMsg}</span>}
          <Button onClick={handleSave} disabled={updateMutation.isPending} className="gap-2">
            {updateMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saved ? "נשמר!" : "שמור טבלה"}
          </Button>
        </div>
      </div>

      <GroupEditor
        title="פלייאוף עליון"
        accentColor="emerald"
        initialRows={(data?.upper ?? []).map(toEditRow)}
        onRowsChange={(rows) => { upperRef.current = rows; }}
      />
      <GroupEditor
        title="פלייאוף תחתון"
        accentColor="rose"
        initialRows={(data?.lower ?? []).map(toEditRow)}
        onRowsChange={(rows) => { lowerRef.current = rows; }}
      />
    </div>
  );
}

function GroupEditor({
  title,
  accentColor,
  initialRows,
  onRowsChange,
}: {
  title: string;
  accentColor: "emerald" | "rose";
  initialRows: EditRow[];
  onRowsChange: (rows: EditRow[]) => void;
}) {
  const [rows, setRows] = useState<EditRow[]>([]);
  const headerClass = accentColor === "emerald" ? "text-emerald-700" : "text-rose-700";

  useEffect(() => {
    setRows(initialRows);
    onRowsChange(initialRows);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialRows.length > 0 ? initialRows[0]._key : "empty"]);

  const update = (next: EditRow[]) => {
    setRows(next);
    onRowsChange(next);
  };

  const updateField = (key: string, field: keyof EditRow, value: string) =>
    update(rows.map((r) => (r._key === key ? { ...r, [field]: value } : r)));

  const moveUp = (idx: number) => {
    if (idx === 0) return;
    const next = [...rows];
    [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
    update(next);
  };

  const moveDown = (idx: number) => {
    if (idx === rows.length - 1) return;
    const next = [...rows];
    [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
    update(next);
  };

  const remove = (key: string) => update(rows.filter((r) => r._key !== key));
  const add = () => update([...rows, emptyRow()]);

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
                <th className="text-right py-2 px-2 font-semibold text-muted-foreground min-w-[140px]">שם קבוצה</th>
                {NUMERIC_FIELDS.map((f) => (
                  <th key={f} className={`text-center py-2 px-1 font-semibold text-muted-foreground ${f === "goalDifference" ? "min-w-[100px]" : "min-w-[60px]"}`}>
                    {FIELD_LABELS[f]}
                  </th>
                ))}
                <th className="text-center py-2 px-1 w-20 font-semibold text-muted-foreground">↕ הזזה</th>
                <th className="w-8"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr key={row._key} className={idx % 2 === 0 ? "bg-white" : "bg-muted/10"}>
                  <td className="text-center px-1 py-2 text-muted-foreground font-medium">{idx + 1}</td>
                  <td className="px-2 py-2">
                    <input
                      type="text"
                      value={row.teamName}
                      onChange={(e) => updateField(row._key, "teamName", e.target.value)}
                      placeholder="שם קבוצה"
                      className="h-12 text-base px-3 w-full min-w-[130px] rounded-md border border-input bg-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                    />
                  </td>
                  {NUMERIC_FIELDS.map((field) => (
                    <td key={field} className="px-1 py-2">
                      {field === "goalDifference" ? (
                        <GoalDiffInput
                          value={row.goalDifference}
                          onChange={(v) => updateField(row._key, "goalDifference", v)}
                        />
                      ) : (
                        <input
                          type="text"
                          inputMode="numeric"
                          value={row[field]}
                          onChange={(e) => updateField(row._key, field, e.target.value.replace(/[^0-9]/g, ""))}
                          className={INPUT_CLS}
                        />
                      )}
                    </td>
                  ))}
                  <td className="px-1 py-2">
                    <div className="flex items-center justify-center gap-0.5">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => moveUp(idx)} disabled={idx === 0}>
                        <ChevronUp className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => moveDown(idx)} disabled={idx === rows.length - 1}>
                        <ChevronDown className="w-4 h-4" />
                      </Button>
                    </div>
                  </td>
                  <td className="px-1 py-2 text-center">
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => remove(row._key)}>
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

function GoalDiffInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const isNeg = value.startsWith("-");
  const absValue = value.replace(/^-/, "");

  const toggleSign = () => {
    onChange(isNeg ? absValue : absValue === "" ? "" : `-${absValue}`);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/[^0-9]/g, "");
    onChange(isNeg && digits !== "" ? `-${digits}` : digits);
  };

  return (
    <div className="flex items-center gap-0.5 h-12" dir="ltr">
      <button
        type="button"
        onClick={toggleSign}
        className="h-12 w-11 shrink-0 flex items-center justify-center rounded-md border border-input bg-muted text-base font-black hover:bg-muted/60 select-none transition-colors"
      >
        {isNeg ? "−" : "+"}
      </button>
      <input
        type="text"
        inputMode="numeric"
        value={absValue}
        onChange={handleChange}
        className={INPUT_CLS}
      />
    </div>
  );
}
