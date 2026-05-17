import { useGetCurrentRound, getGetCurrentRoundQueryKey, useSavePredictions, type MatchWithDetails } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import MatchCard from "./MatchCard";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Target } from "lucide-react";
import CountdownTimer from "./CountdownTimer";
import PodiumDisplay from "./PodiumDisplay";
import GoldenBadge from "./GoldenBadge";

export default function CurrentRound() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [predictions, setPredictions] = useState<Record<number, { home: number | null, away: number | null }>>({});
  const [submittingMatchId, setSubmittingMatchId] = useState<number | null>(null);
  const [clientLockedKeys, setClientLockedKeys] = useState<Set<string>>(new Set());

  const { data: round, isLoading } = useGetCurrentRound({
    query: {
      queryKey: getGetCurrentRoundQueryKey(),
      staleTime: 0,
      refetchInterval: 10_000,
      refetchOnWindowFocus: true,
      retry: false,
    }
  });

  const saveMutation = useSavePredictions();

  useEffect(() => {
    if (round?.matches) {
      const initial: Record<number, { home: number; away: number }> = {};
      round.matches.forEach(match => {
        if (match.userPrediction) {
          initial[match.id] = {
            home: match.userPrediction.predictedHome,
            away: match.userPrediction.predictedAway
          };
        }
      });
      setPredictions(initial);
      setClientLockedKeys(new Set());
    }
  }, [round?.id]);

  if (isLoading) {
    return (
      <div className="space-y-4 mb-8">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    );
  }

  if (!round || round.matches.length === 0) {
    return null;
  }

  const isFinished = round.status === "FINISHED";
  const canEdit = !!user && !user.isAdmin;

  const submittedCount = round.matches.filter(m => m.userPrediction != null).length;
  const totalCount = round.matches.length;

  const handlePredictionChange = (matchId: number, home: number | null, away: number | null) => {
    setPredictions(prev => ({ ...prev, [matchId]: { home, away } }));
  };

  const handleSubmitMatch = (matchId: number) => {
    const pred = predictions[matchId];
    if (!pred || pred.home === null || pred.away === null) return;

    setSubmittingMatchId(matchId);
    saveMutation.mutate(
      { data: { predictions: [{ matchId, predictedHome: pred.home as number, predictedAway: pred.away as number }] } },
      {
        onSuccess: () => {
          toast({ title: "נשמר", description: "הניחוש שלך עודכן" });
          queryClient.invalidateQueries({ queryKey: getGetCurrentRoundQueryKey() });
        },
        onError: (err: any) => {
          toast({ title: "שגיאה", description: err?.response?.data?.error || "נסה שוב", variant: "destructive" });
        },
        onSettled: () => setSubmittingMatchId(null),
      }
    );
  };

  const groups = buildMatchGroups(round.matches);

  return (
    <div className="mb-10">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-black tracking-tight text-primary flex items-center gap-2">
          מחזור {round.number}
          <span className="text-base font-normal text-muted-foreground">({round.matches.length} משחקים)</span>
        </h2>
        {canEdit && !isFinished && (
          <span className={`text-sm font-semibold px-3 py-1 rounded-full border ${
            submittedCount === totalCount
              ? "bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-700/50"
              : "bg-muted/60 text-muted-foreground border-border"
          }`}>
            שלחת {submittedCount} ניחושים מתוך {totalCount}
          </span>
        )}
      </div>

      {round.isGolden && <GoldenBadge />}

      {isFinished && !user?.isAdmin && (
        <div className="bg-green-50 border border-green-200 text-green-800 dark:bg-green-900/20 dark:border-green-700/50 dark:text-green-200 p-4 rounded-lg mb-4 text-center font-medium flex flex-col items-center justify-center gap-1 shadow-sm">
          <span className="text-sm font-semibold opacity-80">סך הנקודות שצברת במחזור</span>
          <span className="text-3xl font-black">{round.totalPointsForUser ?? 0}</span>
        </div>
      )}

      {isFinished && round.podium && round.podium.length > 0 && (
        <PodiumDisplay podium={round.podium} />
      )}

      {user?.isAdmin && !isFinished && (
        <div className="p-3 bg-muted/30 rounded-lg text-center text-sm text-muted-foreground border border-dashed mb-4">
          כמנהל, אינך יכול להגיש ניחושים
        </div>
      )}

      <div className="space-y-6">
        {groups.map(group => {
          const deadlinePassed = group.deadline !== Infinity && group.deadline <= Date.now();
          const isGroupClientLocked = clientLockedKeys.has(group.dateKey) || deadlinePassed;
          const showCountdown = group.hasOpenMatches && !isFinished && !isGroupClientLocked && group.dateKey !== "__no_date__";
          const timerLabel = group.matches.length === 1
            ? "זמן שנותר לנעילת משחק זה"
            : "זמן שנותר לנעילת משחקים אלה";

          const matchList = group.matches.map(match => {
            const displayMatch: MatchWithDetails = isGroupClientLocked
              ? { ...match, matchStatus: "LOCKED" }
              : match;
            return (
              <MatchCard
                key={match.id}
                match={displayMatch}
                isFinished={isFinished}
                predictedHome={
                  isFinished || displayMatch.matchStatus === "LOCKED"
                    ? match.userPrediction?.predictedHome
                    : predictions[match.id]?.home
                }
                predictedAway={
                  isFinished || displayMatch.matchStatus === "LOCKED"
                    ? match.userPrediction?.predictedAway
                    : predictions[match.id]?.away
                }
                onPredictionChange={(h, a) => handlePredictionChange(match.id, h, a)}
                canEdit={canEdit && displayMatch.matchStatus === "OPEN"}
                onSubmit={() => handleSubmitMatch(match.id)}
                isSubmitting={submittingMatchId === match.id}
              />
            );
          });

          return (
            <div key={group.dateKey}>
              {showCountdown ? (
                <div className="rounded-2xl overflow-hidden border-2 border-slate-600 shadow-md">
                  <CountdownTimer
                    deadline={new Date(group.deadline)}
                    label={timerLabel}
                    embedded={true}
                    onExpire={() => {
                      setClientLockedKeys(prev => new Set([...prev, group.dateKey]));
                      queryClient.invalidateQueries({ queryKey: getGetCurrentRoundQueryKey() });
                    }}
                  />
                  <div className="h-0.5 bg-slate-600" />
                  <div className="p-2 space-y-2">
                    {matchList}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {matchList}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface MatchGroup {
  dateKey: string;
  deadline: number;
  hasOpenMatches: boolean;
  matches: MatchWithDetails[];
}

function buildMatchGroups(matches: MatchWithDetails[]): MatchGroup[] {
  const LOCK_BEFORE_MS = 30 * 60 * 1000;

  const byDate = new Map<string, MatchWithDetails[]>();

  for (const match of matches) {
    const key = match.matchDate ?? "__no_date__";
    if (!byDate.has(key)) byDate.set(key, []);
    byDate.get(key)!.push(match);
  }

  const groups: MatchGroup[] = [];

  for (const [key, groupMatches] of byDate.entries()) {
    const firstDate = groupMatches[0]?.matchDate;
    const deadline = firstDate
      ? new Date(firstDate).getTime() - LOCK_BEFORE_MS
      : Infinity;

    groups.push({
      dateKey: key,
      deadline,
      hasOpenMatches: groupMatches.some(m => m.matchStatus === "OPEN"),
      matches: groupMatches,
    });
  }

  groups.sort((a, b) => a.deadline - b.deadline);

  return groups;
}
