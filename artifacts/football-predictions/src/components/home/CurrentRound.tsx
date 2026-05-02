import { useGetCurrentRound, getGetCurrentRoundQueryKey, useSavePredictions } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import MatchCard from "./MatchCard";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Lock, Target } from "lucide-react";
import CountdownTimer from "./CountdownTimer";
import PodiumDisplay from "./PodiumDisplay";
import GoldenBadge from "./GoldenBadge";

export default function CurrentRound() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [predictions, setPredictions] = useState<Record<number, { home: number | null, away: number | null }>>({});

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
    if (round?.matches && round.status === "OPEN") {
      const initial: Record<number, { home: number, away: number }> = {};
      round.matches.forEach(match => {
        if (match.userPrediction) {
          initial[match.id] = {
            home: match.userPrediction.predictedHome,
            away: match.userPrediction.predictedAway
          };
        }
      });
      setPredictions(initial);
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

  const isLocked = round.status === "LOCKED";
  const isFinished = round.status === "FINISHED";
  const canEdit = round.status === "OPEN" && !!user && !user.isAdmin;

  const totalMatches = round.matches.length;
  const completedPredictions = round.matches.filter(
    m => predictions[m.id]?.home !== null && predictions[m.id]?.home !== undefined
      && predictions[m.id]?.away !== null && predictions[m.id]?.away !== undefined
  ).length;
  const allFilled = totalMatches > 0 && completedPredictions === totalMatches;

  const handlePredictionChange = (matchId: number, home: number | null, away: number | null) => {
    setPredictions(prev => ({
      ...prev,
      [matchId]: { home, away }
    }));
  };

  const handleSave = () => {
    const payload = Object.entries(predictions)
      .filter(([, pred]) => pred.home !== null && pred.away !== null)
      .map(([matchId, pred]) => ({
        matchId: parseInt(matchId),
        predictedHome: pred.home as number,
        predictedAway: pred.away as number
      }));

    saveMutation.mutate({ data: { predictions: payload } }, {
      onSuccess: () => {
        toast({ title: "נשמר בהצלחה", description: "הניחושים שלך עודכנו במערכת" });
        queryClient.invalidateQueries({ queryKey: getGetCurrentRoundQueryKey() });
      },
      onError: (err: any) => {
        toast({ title: "שגיאה בשמירה", description: err.response?.data?.error || "נסה שוב מאוחר יותר", variant: "destructive" });
      }
    });
  };

  return (
    <div className="mb-10">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-black tracking-tight text-primary flex items-center gap-2">
          מחזור {round.number}
          {isLocked && <Lock className="w-5 h-5 text-muted-foreground" />}
          {isFinished && <Target className="w-5 h-5 text-green-600" />}
        </h2>

        <div className="text-sm font-medium bg-primary/10 text-primary px-3 py-1 rounded-full">
          {round.usersSubmittedCount} שחקנים שלחו ניחושים
        </div>
      </div>

      {round.isGolden && <GoldenBadge />}

      {round.status === "OPEN" && (
        <CountdownTimer
          matches={round.matches}
          onExpire={async () => {
            try {
              const token = localStorage.getItem("auth_token");
              const res = await fetch("/api/rounds/auto-lock", {
                method: "POST",
                headers: token ? { Authorization: `Bearer ${token}` } : {},
              });
              const data = await res.json().catch(() => ({}));
              if (data?.skipped && data?.reason === "deadline_not_reached") {
                await queryClient.resetQueries({ queryKey: getGetCurrentRoundQueryKey() });
                return;
              }
            } catch {}
            await queryClient.resetQueries({ queryKey: getGetCurrentRoundQueryKey() });
          }}
        />
      )}

      {isLocked && !isFinished && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 p-3 rounded-lg mb-4 text-center font-medium text-sm flex items-center justify-center gap-2">
          <Lock className="w-4 h-4" />
          הניחושים למחזור זה נעולים. בהצלחה!
        </div>
      )}

      {isFinished && !user?.isAdmin && (
        <div className="bg-green-50 border border-green-200 text-green-800 p-4 rounded-lg mb-4 text-center font-medium flex flex-col items-center justify-center gap-1 shadow-sm">
          <span className="text-sm font-semibold opacity-80">סך הנקודות שצברת במחזור</span>
          <span className="text-3xl font-black">{round.totalPointsForUser ?? 0}</span>
        </div>
      )}

      {isFinished && round.podium && round.podium.length > 0 && (
        <PodiumDisplay podium={round.podium} />
      )}

      <div className="space-y-4">
        {round.matches.map(match => (
          <MatchCard
            key={match.id}
            match={match}
            isLocked={isLocked}
            isFinished={isFinished}
            predictedHome={
              isLocked || isFinished
                ? match.userPrediction?.predictedHome
                : predictions[match.id]?.home
            }
            predictedAway={
              isLocked || isFinished
                ? match.userPrediction?.predictedAway
                : predictions[match.id]?.away
            }
            onPredictionChange={(h, a) => handlePredictionChange(match.id, h, a)}
          />
        ))}
      </div>

      {round.status === "OPEN" && (
        <div className="mt-6">
          {user?.isAdmin && (
            <div className="p-3 bg-muted/30 rounded-lg text-center text-sm text-muted-foreground border border-dashed">
              כמנהל, אינך יכול להגיש ניחושים
            </div>
          )}
          {canEdit && (
            <div className="flex flex-col items-end gap-2">
              {!allFilled && (
                <p className="text-sm text-muted-foreground">
                  מלא את כל {totalMatches} הניחושים כדי לשלוח ({completedPredictions}/{totalMatches})
                </p>
              )}
              <Button
                size="lg"
                className="w-full sm:w-auto font-bold px-8 shadow-md"
                onClick={handleSave}
                disabled={saveMutation.isPending || !allFilled}
              >
                {saveMutation.isPending ? "שולח..." : "שלח ניחושים"}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
