import { useGetLeaderboard, getGetLeaderboardQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function LeaderboardPreview() {
  const [expanded, setExpanded] = useState(false);
  const { data, isLoading } = useGetLeaderboard({
    query: {
      queryKey: getGetLeaderboardQueryKey()
    }
  });

  if (isLoading) {
    return (
      <Card className="mb-6 border-accent/20 shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <Trophy className="w-5 h-5 text-accent" />
            <span>טבלת מובילים</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-10 w-full" />)}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!data || data.entries.length === 0) {
    return null;
  }

  const entries = data.entries;
  const previewEntries = entries.slice(0, 3);
  const remainingEntries = entries.slice(3);

  const getRankMedal = (rank: number) => {
    if (rank === 1) return "🥇";
    if (rank === 2) return "🥈";
    if (rank === 3) return "🥉";
    return <span className="text-muted-foreground font-mono w-5 inline-block text-center">{rank}</span>;
  };

  const getRankPrize = (rank: number) => {
    if (rank === 1) return "פרס חתול 🐱";
    if (rank === 2) return "פרס ליוויתן 🐋";
    if (rank === 3) return "פרס רכבת 🚂";
    return null;
  };

  const getRankClass = (rank: number) => {
    if (rank === 1) return "bg-accent/10 border-accent/30 text-accent-foreground font-bold";
    if (rank === 2) return "bg-muted/50 border-muted text-foreground font-semibold";
    if (rank === 3) return "bg-amber-700/10 border-amber-700/20 text-foreground font-medium";
    return "bg-card border-transparent text-muted-foreground";
  };

  const renderEntry = (entry: any, index: number) => (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      key={entry.userId}
      className={`flex items-center justify-between p-3 rounded-lg border ${getRankClass(entry.rank)}`}
    >
      <div className="flex items-center gap-3">
        <div className="text-xl w-8 text-center flex justify-center">{getRankMedal(entry.rank)}</div>
        <div className="flex flex-col">
          <div className="font-medium">{entry.username}</div>
          {getRankPrize(entry.rank) && (
            <div className="text-[11px] text-muted-foreground font-normal">{getRankPrize(entry.rank)}</div>
          )}
        </div>
      </div>
      <div className="font-bold font-mono text-lg">{entry.totalPoints} <span className="text-xs font-normal text-muted-foreground mr-1">נק'</span></div>
    </motion.div>
  );

  return (
    <Card className="mb-8 border-accent/20 shadow-md overflow-hidden relative">
      <div className="absolute top-0 left-0 w-1 h-full bg-accent"></div>
      <CardHeader className="pb-3 bg-muted/20">
        <CardTitle className="text-lg flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-accent" />
            <span>צמרת הטבלה</span>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="space-y-2">
          {previewEntries.map((entry, i) => renderEntry(entry, i))}
          
          <AnimatePresence>
            {expanded && remainingEntries.map((entry, i) => (
              <motion.div
                key={entry.userId}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                {renderEntry(entry, i + 3)}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {remainingEntries.length > 0 && (
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-full mt-4 text-primary hover:text-primary hover:bg-primary/5"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? (
              <>
                <ChevronUp className="w-4 h-4 ml-1" />
                הסתר טבלה מלאה
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4 ml-1" />
                הצג טבלת דירוג מלאה ({entries.length} משתתפים)
              </>
            )}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
