import { useGetPreviousRound, getGetPreviousRoundQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import MatchCard from "./MatchCard";
import { Skeleton } from "@/components/ui/skeleton";
import { History, Target } from "lucide-react";

export default function PreviousRound() {
  const { user } = useAuth();

  const { data: round, isLoading } = useGetPreviousRound({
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

  if (!round || round.matches.length === 0) {
    return null;
  }

  const isAdmin = !!user?.isAdmin;

  return (
    <div className="mb-10 opacity-90 transition-opacity hover:opacity-100">
      <div className="flex items-center gap-2 mb-4">
        <History className="w-5 h-5 text-muted-foreground" />
        <h2 className="text-xl font-bold text-muted-foreground flex items-center gap-2">
          מחזור {round.number}
          <Target className="w-4 h-4 text-green-600" />
        </h2>
      </div>

      {!isAdmin && (
        <div className="bg-green-50 border border-green-200 text-green-800 p-4 rounded-lg mb-4 text-center font-medium flex flex-col items-center justify-center gap-1 shadow-sm">
          <span className="text-sm font-semibold opacity-80">סך הנקודות שצברת במחזור</span>
          <span className="text-3xl font-black">{round.totalPointsForUser ?? 0}</span>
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
