import { useGetPreviousRound, getGetPreviousRoundQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import MatchCard from "./MatchCard";
import { Skeleton } from "@/components/ui/skeleton";
import { History } from "lucide-react";

export default function PreviousRound() {
  const { user } = useAuth();

  const { data: round, isLoading, isError } = useGetPreviousRound({
    query: {
      queryKey: getGetPreviousRoundQueryKey(),
      staleTime: 0,
      refetchInterval: 10_000,
      refetchOnWindowFocus: true,
      retry: 1,
    }
  });

  if (isLoading) {
    return (
      <div className="space-y-4 mb-8 opacity-60">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !round || round.matches.length === 0) {
    return null;
  }

  const isAdmin = !!user?.isAdmin;

  return (
    <div className="mb-10 opacity-90 transition-opacity hover:opacity-100">
      <div className="flex items-center gap-2 mb-4">
        <History className="w-5 h-5 text-muted-foreground" />
        <h2 className="text-xl font-bold text-muted-foreground">מחזור קודם ({round.number})</h2>
      </div>

      {!isAdmin && (
        <div className="bg-muted/30 border border-border p-3 rounded-lg mb-4 text-center font-medium flex items-center justify-between">
          <span className="text-sm font-medium text-muted-foreground">נקודות שצברת:</span>
          <span className="text-xl font-black font-mono">{round.totalPointsForUser ?? 0}</span>
        </div>
      )}

      <div className="space-y-3">
        {round.matches.map(match => (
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
    </div>
  );
}
