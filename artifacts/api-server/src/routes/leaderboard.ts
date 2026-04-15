import { Router, type IRouter } from "express";
import { db, usersTable, pointsTable, matchesTable, predictionsTable } from "@workspace/db";
import { GetLeaderboardResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/leaderboard", async (_req, res): Promise<void> => {
  const users = await db.select().from(usersTable);
  const points = await db.select().from(pointsTable);
  const allMatches = await db.select().from(matchesTable);
  const allPredictions = await db.select().from(predictionsTable);

  // Only finished matches count toward tiebreakers
  const finishedMatches = allMatches.filter(
    m => m.homeScore != null && m.awayScore != null
  );

  const entries = users
    .filter(u => !u.isAdmin)
    .map(u => {
      const p = points.find(pt => pt.userId === u.id);
      const totalPoints = p?.totalPoints ?? 0;

      const userPreds = allPredictions.filter(pred => pred.userId === u.id);

      let exactCount = 0;
      let directionCount = 0;

      for (const pred of userPreds) {
        const match = finishedMatches.find(m => m.id === pred.matchId);
        if (!match || match.homeScore == null || match.awayScore == null) continue;

        if (pred.predictedHome === match.homeScore && pred.predictedAway === match.awayScore) {
          exactCount++;
        } else {
          const predWinner = pred.predictedHome > pred.predictedAway ? "home"
            : pred.predictedHome < pred.predictedAway ? "away" : "draw";
          const actualWinner = match.homeScore > match.awayScore ? "home"
            : match.homeScore < match.awayScore ? "away" : "draw";
          if (predWinner === actualWinner) directionCount++;
        }
      }

      return { userId: u.id, username: u.username, totalPoints, exactCount, directionCount };
    })
    .sort((a, b) => {
      if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
      if (b.exactCount !== a.exactCount) return b.exactCount - a.exactCount;
      return b.directionCount - a.directionCount;
    });

  // Assign ranks with proper tie handling:
  // Users tied on all 3 criteria share the same rank.
  // The next different user gets rank = (position in array + 1), not (shared_rank + 1).
  const rankedEntries = entries.map((entry, index) => {
    let rank = index + 1;
    for (let i = index - 1; i >= 0; i--) {
      const prev = entries[i];
      if (
        prev.totalPoints === entry.totalPoints &&
        prev.exactCount === entry.exactCount &&
        prev.directionCount === entry.directionCount
      ) {
        rank = i + 1;
      } else {
        break;
      }
    }
    return { userId: entry.userId, username: entry.username, totalPoints: entry.totalPoints, rank };
  });

  res.json(GetLeaderboardResponse.parse({ entries: rankedEntries }));
});

export default router;
