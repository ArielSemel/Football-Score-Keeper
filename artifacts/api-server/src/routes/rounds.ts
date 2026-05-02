import { Router, type IRouter } from "express";
import { db, roundsTable, matchesTable, predictionsTable, pointsTable, usersTable } from "@workspace/db";
import { eq, and, desc, asc } from "drizzle-orm";
import {
  GetCurrentRoundResponse,
  GetPreviousRoundResponse,
} from "@workspace/api-zod";
import { requireAuth, type AuthPayload } from "../middlewares/auth";
import type { Request } from "express";

const router: IRouter = Router();

async function buildRoundWithDetails(roundId: number, userId: number | null) {
  const [round] = await db.select().from(roundsTable).where(eq(roundsTable.id, roundId));
  if (!round) return null;

  const matchesRaw = await db.select().from(matchesTable).where(eq(matchesTable.roundId, roundId));
  matchesRaw.sort((a, b) => {
    if (!a.matchDate && !b.matchDate) return a.id - b.id;
    if (!a.matchDate) return 1;
    if (!b.matchDate) return -1;
    return a.matchDate.localeCompare(b.matchDate) || a.id - b.id;
  });
  const matches = matchesRaw;

  const allUsers = await db.select().from(predictionsTable);
  const usersWithPredictions = new Set<number>();
  for (const p of allUsers) {
    const m = matches.find(m => m.id === p.matchId);
    if (m) usersWithPredictions.add(p.userId);
  }
  const usersSubmittedCount = usersWithPredictions.size;

  let userPredictions: Array<{ matchId: number; predictedHome: number; predictedAway: number; id: number; userId: number }> = [];
  if (userId) {
    userPredictions = await db.select().from(predictionsTable).where(eq(predictionsTable.userId, userId));
  }

  const allMatchPredictions = await db.select().from(predictionsTable);

  let totalPointsForUser = 0;
  const matchesWithDetails = matches.map(match => {
    const matchPredictions = allMatchPredictions.filter(p => p.matchId === match.id);
    const totalPreds = matchPredictions.length;

    let homeWins = 0, draws = 0, awayWins = 0;
    for (const p of matchPredictions) {
      if (p.predictedHome > p.predictedAway) homeWins++;
      else if (p.predictedHome === p.predictedAway) draws++;
      else awayWins++;
    }

    const stats = {
      matchId: match.id,
      homeWinPct: totalPreds > 0 ? Math.round((homeWins / totalPreds) * 100) : 0,
      drawPct: totalPreds > 0 ? Math.round((draws / totalPreds) * 100) : 0,
      awayWinPct: totalPreds > 0 ? Math.round((awayWins / totalPreds) * 100) : 0,
      totalPredictions: totalPreds,
    };

    const userPred = userPredictions.find(p => p.matchId === match.id);
    let pointsEarned: number | null = null;

    if (round.status === "FINISHED" && match.homeScore != null && match.awayScore != null && userPred) {
      const multiplier = round.isGolden ? 2 : 1;
      if (userPred.predictedHome === match.homeScore && userPred.predictedAway === match.awayScore) {
        pointsEarned = 3 * multiplier;
      } else {
        const predWinner = userPred.predictedHome > userPred.predictedAway ? "home" :
          userPred.predictedHome < userPred.predictedAway ? "away" : "draw";
        const actualWinner = match.homeScore > match.awayScore ? "home" :
          match.homeScore < match.awayScore ? "away" : "draw";
        pointsEarned = predWinner === actualWinner ? 1 * multiplier : 0;
      }
      totalPointsForUser += pointsEarned;
    }

    return {
      id: match.id,
      roundId: match.roundId,
      homeTeam: match.homeTeam,
      awayTeam: match.awayTeam,
      homeLogoUrl: match.homeLogoUrl ?? null,
      awayLogoUrl: match.awayLogoUrl ?? null,
      matchDate: match.matchDate ?? null,
      homeScore: match.homeScore ?? null,
      awayScore: match.awayScore ?? null,
      userPrediction: userPred ? {
        id: userPred.id,
        userId: userPred.userId,
        matchId: userPred.matchId,
        predictedHome: userPred.predictedHome,
        predictedAway: userPred.predictedAway,
      } : null,
      stats,
      pointsEarned,
    };
  });

  let podium: Array<{ userId: number; username: string; totalPoints: number; rank: number }> = [];

  if (round.status === "FINISHED") {
    const allUsers = await db.select({ id: usersTable.id, username: usersTable.username, isAdmin: usersTable.isAdmin }).from(usersTable);
    const roundMatchIds = new Set(matches.map(m => m.id));
    const finishedMatches = matches.filter(m => m.homeScore != null && m.awayScore != null);

    const scores = allUsers
      .filter(u => !u.isAdmin)
      .map(u => {
        const userPreds = allMatchPredictions.filter(p => roundMatchIds.has(p.matchId) && p.userId === u.id);
        let pts = 0, exact = 0, direction = 0;
        const multiplier = round.isGolden ? 2 : 1;
        for (const pred of userPreds) {
          const match = finishedMatches.find(m => m.id === pred.matchId);
          if (!match) continue;
          if (pred.predictedHome === match.homeScore && pred.predictedAway === match.awayScore) {
            pts += 3 * multiplier; exact++;
          } else {
            const pw = pred.predictedHome > pred.predictedAway ? "home" : pred.predictedHome < pred.predictedAway ? "away" : "draw";
            const aw = match.homeScore! > match.awayScore! ? "home" : match.homeScore! < match.awayScore! ? "away" : "draw";
            if (pw === aw) { pts += 1 * multiplier; direction++; }
          }
        }
        return { userId: u.id, username: u.username, totalPoints: pts, exactCount: exact, directionCount: direction };
      })
      .sort((a, b) => {
        if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
        if (b.exactCount !== a.exactCount) return b.exactCount - a.exactCount;
        if (b.directionCount !== a.directionCount) return b.directionCount - a.directionCount;
        return a.userId - b.userId;
      });

    podium = scores.slice(0, 3).map((s, i) => ({
      userId: s.userId,
      username: s.username,
      totalPoints: s.totalPoints,
      rank: i + 1,
    }));
  }

  return {
    id: round.id,
    number: round.number,
    isCurrent: round.isCurrent,
    status: round.status,
    isGolden: round.isGolden,
    matches: matchesWithDetails,
    totalPointsForUser: round.status === "FINISHED" ? totalPointsForUser : null,
    usersSubmittedCount,
    podium,
  };
}

router.post("/rounds/auto-lock", requireAuth, async (req, res): Promise<void> => {
  const [round] = await db
    .select()
    .from(roundsTable)
    .where(and(eq(roundsTable.isCurrent, true), eq(roundsTable.status, "OPEN")));

  if (!round) {
    res.status(404).json({ error: "No open current round" });
    return;
  }

  if (round.lockOverrideUntil && round.lockOverrideUntil > new Date()) {
    res.json({ id: round.id, status: round.status, skipped: true, overrideUntil: round.lockOverrideUntil });
    return;
  }

  const matches = await db
    .select({ matchDate: matchesTable.matchDate })
    .from(matchesTable)
    .where(eq(matchesTable.roundId, round.id));

  const timestamps = matches
    .map(m => (m.matchDate ? new Date(m.matchDate).getTime() : NaN))
    .filter(t => !isNaN(t));

  if (timestamps.length > 0) {
    const currentDeadline = Math.min(...timestamps) - 3_600_000;
    if (currentDeadline > Date.now()) {
      req.log.info({ roundId: round.id, currentDeadline }, "Auto-lock rejected — deadline not yet reached per DB");
      res.json({ id: round.id, status: round.status, skipped: true, reason: "deadline_not_reached" });
      return;
    }
  }

  const [locked] = await db
    .update(roundsTable)
    .set({ status: "LOCKED" })
    .where(eq(roundsTable.id, round.id))
    .returning();

  res.json({ id: locked.id, status: locked.status });
});

router.get("/rounds/current", requireAuth, async (req, res): Promise<void> => {
  res.set("Cache-Control", "no-store");
  const user = (req as Request & { user: AuthPayload }).user;
  const [round] = await db.select().from(roundsTable).where(eq(roundsTable.isCurrent, true));
  if (!round) {
    res.status(404).json({ error: "No current round" });
    return;
  }
  const data = await buildRoundWithDetails(round.id, user.userId);
  if (!data) {
    res.status(404).json({ error: "Round not found" });
    return;
  }
  res.json(GetCurrentRoundResponse.parse(data));
});

router.get("/rounds/previous", requireAuth, async (req, res): Promise<void> => {
  const user = (req as Request & { user: AuthPayload }).user;
  const finished = await db
    .select()
    .from(roundsTable)
    .where(and(eq(roundsTable.status, "FINISHED"), eq(roundsTable.isCurrent, false)))
    .orderBy(desc(roundsTable.number));

  if (finished.length === 0) {
    res.json([]);
    return;
  }
  const rounds = await Promise.all(
    finished.map(r => buildRoundWithDetails(r.id, user.userId))
  );
  const validRounds = rounds.filter(Boolean);
  res.json(GetPreviousRoundResponse.parse(validRounds));
});

export default router;
