import { useGetStandings, getGetStandingsQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import type { StandingRow } from "@workspace/api-client-react";

export default function LeagueStandings() {
  const [expanded, setExpanded] = useState(false);

  const { data, isLoading } = useGetStandings({
    query: {
      queryKey: getGetStandingsQueryKey(),
      staleTime: 5 * 60 * 1000,
      refetchInterval: 10 * 60 * 1000,
      refetchOnWindowFocus: true,
      retry: false,
    },
  });

  if (isLoading) {
    return (
      <div className="mb-6">
        <Skeleton className="h-12 w-full rounded-2xl" />
      </div>
    );
  }

  if (!data || (data.upper.length === 0 && data.lower.length === 0)) return null;

  return (
    <div className="mb-6 bg-white border border-border/60 rounded-2xl shadow-sm overflow-hidden">
      <button
        className="w-full flex items-center justify-between px-4 py-3 cursor-pointer select-none"
        onClick={() => setExpanded(v => !v)}
      >
        <div className="flex items-center gap-2">
          <Trophy className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-semibold text-muted-foreground">טבלת ליגת העל</span>
        </div>
        {expanded
          ? <ChevronUp className="w-4 h-4 text-muted-foreground" />
          : <ChevronDown className="w-4 h-4 text-muted-foreground" />
        }
      </button>

      {expanded && (
        <div className="border-t border-border/40">
          {data.upper.length > 0 && (
            <StandingsTable
              title="פלייאוף עליון"
              rows={data.upper}
              accentColor="emerald"
            />
          )}
          {data.lower.length > 0 && (
            <StandingsTable
              title="פלייאוף תחתון"
              rows={data.lower}
              accentColor="rose"
            />
          )}
          {data.scrapedAt && (
            <p className="text-[9px] text-muted-foreground/50 text-center pb-2">
              עודכן לאחרונה: {new Date(data.scrapedAt).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function StandingsTable({
  title,
  rows,
  accentColor,
}: {
  title: string;
  rows: StandingRow[];
  accentColor: "emerald" | "rose";
}) {
  const headerBg = accentColor === "emerald" ? "bg-emerald-600" : "bg-rose-600";

  return (
    <div className="mb-1 last:mb-0">
      <div className={`${headerBg} px-4 py-1.5 flex items-center gap-2`}>
        <span className="text-white text-xs font-bold tracking-wide">{title}</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-muted/30">
              <th className="text-right pr-3 pl-1 py-1.5 text-[10px] font-semibold text-muted-foreground w-6">#</th>
              <th className="text-right py-1.5 text-[10px] font-semibold text-muted-foreground">קבוצה</th>
              <th className="text-center px-1 py-1.5 text-[10px] font-semibold text-muted-foreground w-7">מ'</th>
              <th className="text-center px-1 py-1.5 text-[10px] font-semibold text-muted-foreground w-7">נ'</th>
              <th className="text-center px-1 py-1.5 text-[10px] font-semibold text-muted-foreground w-7">ת'</th>
              <th className="text-center px-1 py-1.5 text-[10px] font-semibold text-muted-foreground w-7">ה'</th>
              <th className="text-center px-1 py-1.5 text-[10px] font-semibold text-muted-foreground w-8">הפרש</th>
              <th className="text-center px-2 py-1.5 text-[10px] font-bold text-muted-foreground w-8">נק'</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr
                key={row.teamName}
                className={idx % 2 === 0 ? "bg-white" : "bg-muted/10"}
              >
                <td className="text-right pr-3 pl-1 py-2">
                  <PositionBadge position={row.position} accentColor={accentColor} isLast={idx === rows.length - 1} />
                </td>
                <td className="py-2 text-right font-medium text-foreground text-[11px] pr-1">
                  {row.teamNameHe}
                </td>
                <td className="text-center px-1 py-2 text-muted-foreground">{row.played}</td>
                <td className="text-center px-1 py-2 text-muted-foreground">{row.won}</td>
                <td className="text-center px-1 py-2 text-muted-foreground">{row.drawn}</td>
                <td className="text-center px-1 py-2 text-muted-foreground">{row.lost}</td>
                <td className="text-center px-1 py-2 text-muted-foreground">
                  {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
                </td>
                <td className="text-center px-2 py-2">
                  <span className="font-black text-foreground text-[12px]">{row.points}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PositionBadge({ position, accentColor, isLast }: { position: number; accentColor: "emerald" | "rose"; isLast: boolean }) {
  const isTop = accentColor === "emerald" && position === 1;
  const isBottom = accentColor === "rose" && isLast;

  if (isTop) {
    return <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[10px]">{position}</span>;
  }
  if (isBottom) {
    return <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-rose-100 text-rose-700 font-bold text-[10px]">{position}</span>;
  }
  return <span className="text-muted-foreground font-medium">{position}</span>;
}
