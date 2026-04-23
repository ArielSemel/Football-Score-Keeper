type PodiumEntry = { userId: number; username: string; totalPoints: number; rank: number };

const PLATFORM = {
  1: { height: "h-24", bg: "bg-gradient-to-b from-yellow-300 to-yellow-500", border: "border-yellow-400", numColor: "text-yellow-900", medal: "🥇" },
  2: { height: "h-16", bg: "bg-gradient-to-b from-slate-300 to-slate-400", border: "border-slate-400", numColor: "text-slate-800", medal: "🥈" },
  3: { height: "h-12", bg: "bg-gradient-to-b from-amber-600 to-amber-700", border: "border-amber-700", numColor: "text-amber-100", medal: "🥉" },
} as const;

function PodiumColumn({ entry, isEmpty }: { entry?: PodiumEntry; isEmpty?: boolean }) {
  const rank = entry?.rank ?? 3;
  const style = PLATFORM[rank as 1 | 2 | 3] ?? PLATFORM[3];

  if (isEmpty || !entry) {
    return (
      <div className="flex flex-col items-center flex-1 max-w-[90px]">
        <div className="h-8" />
        <div className={`w-full ${style.height} ${style.bg} border-t-2 ${style.border} rounded-t-sm opacity-30 flex items-center justify-center`}>
          <span className={`text-2xl font-black ${style.numColor} opacity-50`}>{rank}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center flex-1 max-w-[90px]">
      <span className="text-xl mb-0.5">{style.medal}</span>
      <span className="text-xs font-bold text-foreground text-center leading-tight mb-1 truncate w-full text-center px-1">
        {entry.username}
      </span>
      <div className={`w-full ${style.height} ${style.bg} border-t-2 ${style.border} rounded-t-sm flex flex-col items-center justify-center gap-0.5`}>
        <span className={`text-xl font-black ${style.numColor}`}>{rank}</span>
        <span className={`text-xs font-bold ${style.numColor} opacity-80`}>{entry.totalPoints} נק'</span>
      </div>
    </div>
  );
}

export default function PodiumDisplay({ podium }: { podium: PodiumEntry[] }) {
  if (!podium || podium.length === 0) return null;

  const first = podium.find(p => p.rank === 1);
  const second = podium.find(p => p.rank === 2);
  const third = podium.find(p => p.rank === 3);

  return (
    <div className="mb-4 px-2 pt-3 pb-0 bg-gradient-to-b from-primary/5 to-transparent rounded-xl border border-primary/10">
      <div className="text-xs font-semibold text-muted-foreground mb-2 text-center tracking-wide">🏆 פודיום המחזור</div>
      <div className="flex items-end gap-1 justify-center" dir="ltr">
        <PodiumColumn entry={second} isEmpty={!second} />
        <PodiumColumn entry={first} isEmpty={!first} />
        <PodiumColumn entry={third} isEmpty={!third} />
      </div>
    </div>
  );
}
