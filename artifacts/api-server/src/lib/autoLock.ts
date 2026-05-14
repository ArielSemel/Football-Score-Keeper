import { db, roundsTable, matchesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { logger } from "./logger";

const matchTimers = new Map<number, ReturnType<typeof setTimeout>>();

async function lockMatch(matchId: number): Promise<void> {
  try {
    const [match] = await db
      .update(matchesTable)
      .set({ matchStatus: "LOCKED" })
      .where(and(eq(matchesTable.id, matchId), eq(matchesTable.matchStatus, "OPEN")))
      .returning();

    if (!match) {
      logger.info({ matchId }, "Match already locked or not found");
      return;
    }

    logger.info({ matchId }, "Match auto-locked by deadline");

    const roundId = match.roundId;
    const allMatches = await db
      .select({ matchStatus: matchesTable.matchStatus })
      .from(matchesTable)
      .where(eq(matchesTable.roundId, roundId));

    const allLocked = allMatches.length > 0 && allMatches.every(m => m.matchStatus === "LOCKED");

    if (allLocked) {
      const [round] = await db
        .update(roundsTable)
        .set({ status: "LOCKED" })
        .where(and(eq(roundsTable.id, roundId), eq(roundsTable.status, "OPEN")))
        .returning();
      if (round) {
        logger.info({ roundId }, "Round auto-locked — all matches locked");
      }
    }
  } catch (err) {
    logger.error({ err, matchId }, "Failed to auto-lock match");
  } finally {
    matchTimers.delete(matchId);
  }
}

export async function scheduleAutoLock(): Promise<void> {
  for (const timer of matchTimers.values()) clearTimeout(timer);
  matchTimers.clear();

  const openRounds = await db
    .select({ id: roundsTable.id })
    .from(roundsTable)
    .where(eq(roundsTable.status, "OPEN"));

  for (const round of openRounds) {
    const matches = await db
      .select({ id: matchesTable.id, matchDate: matchesTable.matchDate, matchStatus: matchesTable.matchStatus })
      .from(matchesTable)
      .where(eq(matchesTable.roundId, round.id));

    for (const match of matches) {
      if (match.matchStatus === "LOCKED") continue;
      if (!match.matchDate) continue;

      const matchTime = new Date(match.matchDate).getTime();
      if (isNaN(matchTime)) continue;

      const deadline = matchTime - 30 * 60 * 1000;
      const msUntilDeadline = deadline - Date.now();

      if (msUntilDeadline <= 0) {
        logger.info({ matchId: match.id }, "Match deadline already passed — locking now");
        await lockMatch(match.id);
      } else {
        logger.info({ matchId: match.id, msUntilDeadline }, "Scheduled auto-lock for match");
        const timer = setTimeout(() => lockMatch(match.id), msUntilDeadline);
        matchTimers.set(match.id, timer);
      }
    }

    // After processing all matches, do a fresh check: if every match in this round
    // is now LOCKED (handles server restarts where matches were already locked in DB
    // but the round status was never updated), lock the round.
    const freshMatches = await db
      .select({ matchStatus: matchesTable.matchStatus })
      .from(matchesTable)
      .where(eq(matchesTable.roundId, round.id));

    const allLocked = freshMatches.length > 0 && freshMatches.every(m => m.matchStatus === "LOCKED");
    if (allLocked) {
      const [updatedRound] = await db
        .update(roundsTable)
        .set({ status: "LOCKED" })
        .where(and(eq(roundsTable.id, round.id), eq(roundsTable.status, "OPEN")))
        .returning();
      if (updatedRound) {
        logger.info({ roundId: round.id }, "Round locked — all matches were already locked at startup");
      }
    }
  }
}
