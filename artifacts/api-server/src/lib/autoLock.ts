import { db, roundsTable, matchesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { logger } from "./logger";

const matchTimers = new Map<number, ReturnType<typeof setTimeout>>();

// Lock a single match and, if all matches in the round are now locked, lock the round.
// Called from timers (real-time) and from scheduleAutoLock (startup / round-status change).
async function lockMatch(matchId: number): Promise<void> {
  try {
    const [match] = await db
      .update(matchesTable)
      .set({ matchStatus: "LOCKED" })
      .where(and(eq(matchesTable.id, matchId), eq(matchesTable.matchStatus, "OPEN")))
      .returning();

    let roundId: number;

    if (!match) {
      // Already locked at startup restart — still need round check.
      const [existing] = await db
        .select({ roundId: matchesTable.roundId })
        .from(matchesTable)
        .where(eq(matchesTable.id, matchId));
      if (!existing) {
        logger.info({ matchId }, "Match not found");
        return;
      }
      logger.info({ matchId }, "Match already locked — checking round");
      roundId = existing.roundId;
    } else {
      logger.info({ matchId }, "Match auto-locked by deadline");
      roundId = match.roundId;
    }

    const allMatches = await db
      .select({ matchStatus: matchesTable.matchStatus })
      .from(matchesTable)
      .where(eq(matchesTable.roundId, roundId));

    const allLocked =
      allMatches.length > 0 && allMatches.every(m => m.matchStatus === "LOCKED");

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

// Full reschedule: called at server startup and when a round's status changes.
// NOT called when individual matches are created/updated (use scheduleMatchLock instead).
export async function scheduleAutoLock(): Promise<void> {
  for (const timer of matchTimers.values()) clearTimeout(timer);
  matchTimers.clear();

  const openRounds = await db
    .select({ id: roundsTable.id })
    .from(roundsTable)
    .where(eq(roundsTable.status, "OPEN"));

  for (const round of openRounds) {
    const matches = await db
      .select({
        id: matchesTable.id,
        matchDate: matchesTable.matchDate,
        matchStatus: matchesTable.matchStatus,
      })
      .from(matchesTable)
      .where(eq(matchesTable.roundId, round.id));

    for (const match of matches) {
      if (match.matchStatus === "LOCKED") continue; // already locked, skip scheduling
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

    // After the loop, ALL existing matches have been processed.
    // Safe to do a fresh check here because scheduleAutoLock is only called at startup
    // or after a round-status change — never during incremental match creation.
    const fresh = await db
      .select({ matchStatus: matchesTable.matchStatus })
      .from(matchesTable)
      .where(eq(matchesTable.roundId, round.id));

    const allLocked = fresh.length > 0 && fresh.every(m => m.matchStatus === "LOCKED");
    if (allLocked) {
      const [updated] = await db
        .update(roundsTable)
        .set({ status: "LOCKED" })
        .where(and(eq(roundsTable.id, round.id), eq(roundsTable.status, "OPEN")))
        .returning();
      if (updated) {
        logger.info({ roundId: round.id }, "Round locked — all matches were already locked at startup");
      }
    }
  }
}

// Schedule (or reschedule) the auto-lock timer for a single newly created / updated match.
// Does NOT do a full round rescan — only handles this specific match.
export async function scheduleMatchLock(matchId: number, matchDate: string | null): Promise<void> {
  // Cancel any existing timer for this match first.
  const existing = matchTimers.get(matchId);
  if (existing) {
    clearTimeout(existing);
    matchTimers.delete(matchId);
  }

  if (!matchDate) return;

  const matchTime = new Date(matchDate).getTime();
  if (isNaN(matchTime)) return;

  const deadline = matchTime - 30 * 60 * 1000;
  const msUntilDeadline = deadline - Date.now();

  if (msUntilDeadline <= 0) {
    logger.info({ matchId }, "New match deadline already passed — locking now");
    await lockMatch(matchId);
  } else {
    logger.info({ matchId, msUntilDeadline }, "Scheduled auto-lock for new/updated match");
    const timer = setTimeout(() => lockMatch(matchId), msUntilDeadline);
    matchTimers.set(matchId, timer);
  }
}

// Cancel the auto-lock timer for a match (called when match is deleted).
export function cancelMatchLock(matchId: number): void {
  const timer = matchTimers.get(matchId);
  if (timer) {
    clearTimeout(timer);
    matchTimers.delete(matchId);
    logger.info({ matchId }, "Cancelled auto-lock for deleted match");
  }
}
