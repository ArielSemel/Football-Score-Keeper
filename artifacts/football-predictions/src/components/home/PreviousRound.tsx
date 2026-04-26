import { useGetPreviousRound, getGetPreviousRoundQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import MatchCard from "./MatchCard";
import { Skeleton } from "@/components/ui/skeleton";
import { History, Target, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import PodiumDisplay from "./PodiumDisplay";
import GoldenBadge from "./GoldenBadge";

function PreviousRoundSection({ round, isAdmin, defaultExpanded }: { round: any; isAdmin: boolean; defaultExpanded?: boolean }) {
  const [expanded, setExpanded] = useState(defaultExpanded ?? false);

  return (
    <div className="mb-6 opacity-90 transition-opacity hover:opacity-100">
      <div
        className="flex items-center justify-between mb-3 cursor-pointer select-none"
        onClick={() => setExpanded(v => !v)}
      >
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-muted-foreground" />
          <h2 className="text-xl font-bold text-muted-foreground flex items-center gap-2">
            מחזור {round.number}
            <Target className="w-4 h-4 text-green-600" />
            {round.isGolden && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ background: "#fef3c7", color: "#92400e", border: "1px solid #d97706" }}>
                ✨ זהב
              </span>
            )}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {!isAdmin && (
            <span className="text-sm font-bold text-green-700 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full">
              {round.totalPointsForUser ?? 0} נק'
            </span>
          )}
          {expanded
            ? <ChevronUp className="w-4 h-4 text-muted-foreground" />
            : <ChevronDown className="w-4 h-4 text-muted-foreground" />
          }
        </div>
      </div>

      {expanded && (
        <>
          {round.isGolden && <GoldenBadge />}
          {round.podium && round.podium.length > 0 && (
            <PodiumDisplay podium={round.podium} />
          )}
          {!isAdmin && (
            <div className="bg-green-50 border border-green-200 text-green-800 p-4 rounded-lg mb-4 text-center font-medium flex flex-col items-center justify-center gap-1 shadow-sm">
              <span className="text-sm font-semibold opacity-80">סך הנקודות שצברת במחזור</span>
              <span className="text-3xl font-black">{round.totalPointsForUser ?? 0}</span>
            </div>
          )}
          <div className="space-y-3">
            {round.matches.map((match: any) => (
              <MatchCard
                key={match.id}
                match={match}
                isLocked={false}
                isFinished={true}
                predictedHome={match.userPrediction?.predictedHome}
                predictedAway={match.userPrediction?.predictedAway}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function PreviousRound() {
  const { user } = useAuth();

  const { data: rounds, isLoading } = useGetPreviousRound({
    query: {
      queryKey: getGetPreviousRoundQueryKey(),
      staleTime: 0,
      refetchInterval: 10_000,
      refetchOnWindowFocus: true,
      retry: false,
    }
  });

  if (isLoading) {
    return (
      <div className="space-y-3 mb-8 opacity-60">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    );
  }

  if (!rounds || rounds.length === 0) {
    return null;
  }

  const isAdmin = !!user?.isAdmin;

  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-base font-semibold text-muted-foreground">מחזורים קודמים</span>
      </div>
      {rounds.map((round) => (
        <PreviousRoundSection key={round.id} round={round} isAdmin={isAdmin} defaultExpanded={false} />
      ))}
    </div>
  );
}
