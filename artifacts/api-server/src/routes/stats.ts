import { Router, type IRouter } from "express";
import { db, roundsTable, matchesTable, predictionsTable } from "@workspace/db";
import { eq, and, asc } from "drizzle-orm";
import { GetMyStatsResponse } from "@workspace/api-zod";
import { requireAuth, type AuthPayload } from "../middlewares/auth";
import type { Request } from "express";

const router: IRouter = Router();

router.get("/stats/me", requireAuth, async (req, res): Promise<void> => {
  const user = (req as Request & { user: AuthPayload }).user;
  const userId = user.userId;

  const finishedRounds = await db
    .select()
    .from(roundsTable)
    .where(eq(roundsTable.status, "FINISHED"))
    .orderBy(asc(roundsTable.number));

  if (finishedRounds.length === 0) {
    res.json(GetMyStatsResponse.parse({
      totalExact: 0,
      totalDirection: 0,
      totalMissed: 0,
      roundsHistory: [],
    }));
    return;
  }

  const roundIds = finishedRounds.map(r => r.id);

  const allMatches = await db
    .select()
    .from(matchesTable)
    .where(and(...roundIds.map(id => eq(matchesTable.roundId, id))));

  const userPredictions = await db
    .select()
    .from(predictionsTable)
    .where(eq(predictionsTable.userId, userId));

  let totalExact = 0;
  let totalDirection = 0;
  let totalMissed = 0;

  const roundsHistory = finishedRounds.map(round => {
    const roundMatches = allMatches.filter(m => m.roundId === round.id && m.homeScore != null && m.awayScore != null);
    const multiplier = round.isGolden ? 2 : 1;
    let roundPoints = 0;

    for (const match of roundMatches) {
      const pred = userPredictions.find(p => p.matchId === match.id);
      if (!pred) continue;

      if (pred.predictedHome === match.homeScore && pred.predictedAway === match.awayScore) {
        roundPoints += 3 * multiplier;
        totalExact++;
      } else {
        const predWinner = pred.predictedHome > pred.predictedAway ? "home"
          : pred.predictedHome < pred.predictedAway ? "away" : "draw";
        const actualWinner = match.homeScore! > match.awayScore! ? "home"
          : match.homeScore! < match.awayScore! ? "away" : "draw";

        if (predWinner === actualWinner) {
          roundPoints += 1 * multiplier;
          totalDirection++;
        } else {
          totalMissed++;
        }
      }
    }

    return {
      roundNumber: round.number,
      points: roundPoints,
      isGolden: round.isGolden,
    };
  });

  res.json(GetMyStatsResponse.parse({
    totalExact,
    totalDirection,
    totalMissed,
    roundsHistory,
  }));
});

export default router;
