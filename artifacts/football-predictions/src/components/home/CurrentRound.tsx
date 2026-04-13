import { useGetCurrentRound, getGetCurrentRoundQueryKey, useSavePredictions } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import MatchCard from "./MatchCard";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Lock, CalendarClock, Target } from "lucide-react";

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
    }
  });

  const saveMutation = useSavePredictions();

  // Initialize predictions state from user's existing predictions
  useEffect(() => {
    if (round?.matches) {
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
  }, [round]);

  if (isLoading) {
    return (
      <div className="space-y-4 mb-8">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    );
  }

  if (!round) {
    return (
      <Card className="mb-8 border-dashed border-2 bg-muted/10">
        <CardContent className="flex flex-col items-center justify-center p-8 text-center text-muted-foreground">
          <CalendarClock className="w-12 h-12 mb-3 text-muted-foreground/50" />
          <p className="font-medium text-lg">אין מחזור פעיל כרגע</p>
          <p className="text-sm">המתן שהמנהל יפתח מחזור חדש</p>
        </CardContent>
      </Card>
    );
  }

  const isLocked = round.status === "LOCKED";
  const isFinished = round.status === "FINISHED";
  const canEdit = round.status === "OPEN" && !!user && !user.isAdmin;

  const totalMatches = round.matches.length;
  const completedPredictions = round.matches.filter(
    m => predictions[m.id]?.home !== null && predictions[m.id]?.home !== undefined
      && predictions[m.id]?.away !== null && predictions[m.id]?.away !== undefined
  ).length;
  const allFilled = completedPredictions === totalMatches;
  const remaining = totalMatches - completedPredictions;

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
      onError: (err) => {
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

      {isLocked && !isFinished && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 p-3 rounded-lg mb-4 text-center font-medium text-sm flex items-center justify-center gap-2">
          <Lock className="w-4 h-4" />
          הניחושים למחזור זה נעולים. בהצלחה!
        </div>
      )}

      {isFinished && !user?.isAdmin && (
        <div className="bg-green-50 border border-green-200 text-green-800 p-4 rounded-lg mb-4 text-center font-medium flex flex-col items-center justify-center gap-1 shadow-sm">
          <span className="text-sm uppercase tracking-wider font-bold opacity-80">סך נקודות למחזור</span>
          <span className="text-3xl font-black">{round.totalPointsForUser ?? 0}</span>
        </div>
      )}

      <div className="space-y-4">
        {round.matches.map(match => (
          <MatchCard 
            key={match.id}
            match={match}
            isLocked={isLocked}
            isFinished={isFinished}
            predictedHome={predictions[match.id]?.home}
            predictedAway={predictions[match.id]?.away}
            onPredictionChange={(h, a) => handlePredictionChange(match.id, h, a)}
          />
        ))}
      </div>

      {round.status === "OPEN" && (
        <div className="mt-6">
          {!user && (
            <div className="p-4 bg-muted/50 rounded-lg text-center text-sm font-medium border border-dashed">
              התחבר כדי לשלוח את הניחושים שלך
            </div>
          )}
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
