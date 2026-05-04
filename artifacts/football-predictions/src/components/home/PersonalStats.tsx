import { useGetMyStats, getGetMyStatsQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { BarChart2, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";

export default function PersonalStats() {
  const [expanded, setExpanded] = useState(false);

  const { data, isLoading } = useGetMyStats({
    query: {
      queryKey: getGetMyStatsQueryKey(),
      staleTime: 30_000,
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

  if (!data || data.roundsHistory.length === 0) return null;

  const chartData = data.roundsHistory.map(r => ({
    name: `${r.roundNumber}`,
    points: r.points,
    isGolden: r.isGolden,
    roundNumber: r.roundNumber,
  }));

  return (
    <div className="mb-6 bg-white border border-border/60 rounded-2xl shadow-sm overflow-hidden">
      <button
        className="w-full flex items-center justify-between px-4 py-3 cursor-pointer select-none"
        onClick={() => setExpanded(v => !v)}
      >
        <div className="flex items-center gap-2">
          <BarChart2 className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-semibold text-muted-foreground">הסטטיסטיקה שלי</span>
        </div>
        {expanded
          ? <ChevronUp className="w-4 h-4 text-muted-foreground" />
          : <ChevronDown className="w-4 h-4 text-muted-foreground" />
        }
      </button>

      {expanded && (
        <>
          <div className="border-t border-border/40">
            <p className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest text-center pt-3 pb-2">
              נתוני הניחושים שלי
            </p>
            <div className="grid grid-cols-3 divide-x divide-x-reverse divide-border/40 border-b border-border/40">
              <StatPill emoji="🎯" label="מדויק" value={data.totalExact} colorClass="text-emerald-700" bgClass="bg-emerald-50" />
              <StatPill emoji="↗️" label="כיוון נכון" value={data.totalDirection} colorClass="text-amber-700" bgClass="bg-amber-50" />
              <StatPill emoji="❌" label="פספוס" value={data.totalMissed} colorClass="text-red-700" bgClass="bg-red-50" />
            </div>
          </div>

          <div className="px-2 pt-3 pb-3">
            <p className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest text-center mb-3">
              גרף הניקוד שלי
            </p>
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={chartData} margin={{ top: 8, right: 8, left: 32, bottom: 20 }}>
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                  label={{ value: "מחזורים", position: "insideBottom", offset: -10, fontSize: 11, fill: "#475569", fontWeight: 600 }}
                />
                <YAxis
                  tick={(props: { x: number; y: number; payload: { value: number } }) => (
                    <text
                      x={props.x - 4}
                      y={props.y}
                      fill="#64748b"
                      fontSize={10}
                      textAnchor="end"
                      dominantBaseline="middle"
                    >
                      {props.payload.value}
                    </text>
                  )}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                  width={30}
                  label={{ value: "נקודות", angle: -90, position: "insideLeft", dx: -18, fontSize: 11, fill: "#475569", fontWeight: 600 }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="bg-white border border-border shadow-md rounded-lg px-3 py-2 text-right text-xs">
                        <p className="font-bold text-foreground">
                          מחזור {d.roundNumber}{d.isGolden ? " ✨" : ""}
                        </p>
                        <p className="text-green-700 font-semibold">{d.points} נקודות</p>
                      </div>
                    );
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="points"
                  stroke="#16a34a"
                  strokeWidth={2}
                  dot={(props) => {
                    const { cx, cy, payload } = props;
                    if (payload.isGolden) {
                      return (
                        <g key={`dot-${payload.roundNumber}`}>
                          <circle cx={cx} cy={cy} r={6} fill="#f59e0b" stroke="#fff" strokeWidth={2} />
                          <text x={cx} y={cy + 1} textAnchor="middle" dominantBaseline="middle" fontSize={8}>✨</text>
                        </g>
                      );
                    }
                    return <circle key={`dot-${payload.roundNumber}`} cx={cx} cy={cy} r={3} fill="#16a34a" stroke="#fff" strokeWidth={1.5} />;
                  }}
                  activeDot={{ r: 5, fill: "#16a34a" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}

function StatPill({
  emoji, label, value, colorClass, bgClass
}: {
  emoji: string; label: string; value: number; colorClass: string; bgClass: string;
}) {
  return (
    <div className={`flex flex-col items-center gap-0.5 py-3 ${bgClass}`}>
      <span className="text-lg leading-none">{emoji}</span>
      <span className={`text-xl font-black leading-tight ${colorClass}`}>{value}</span>
      <span className="text-[9px] text-muted-foreground font-medium">{label}</span>
    </div>
  );
}
