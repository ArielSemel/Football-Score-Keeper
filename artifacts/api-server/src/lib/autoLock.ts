import { db, roundsTable, matchesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { logger } from "./logger";

const activeTimers = new Map<number, ReturnType<typeof setTimeout>>();

async function lockRound(roundId: number): Promise<void> {
  try {
    const [existing] = await db.select().from(roundsTable).where(eq(roundsTable.id, roundId));
    if (!existing) return;
    if (existing.lockOverrideUntil && existing.lockOverrideUntil > new Date()) {
      const msLeft = existing.lockOverrideUntil.getTime() - Date.now();
      logger.info({ roundId, overrideUntil: existing.lockOverrideUntil }, "Auto-lock skipped — lockOverrideUntil active, rescheduling");
      const timer = setTimeout(() => lockRound(roundId), msLeft + 1000);
      activeTimers.set(roundId, timer);
      return;
    }
    const [round] = await db
      .update(roundsTable)
      .set({ status: "LOCKED" })
      .where(and(eq(roundsTable.id, roundId), eq(roundsTable.status, "OPEN")))
      .returning();
    if (round) {
      logger.info({ roundId }, "Round auto-locked by deadline");
    }
  } catch (err) {
    logger.error({ err, roundId }, "Failed to auto-lock round");
  } finally {
    activeTimers.delete(roundId);
  }
}

export async function scheduleAutoLock(): Promise<void> {
  for (const [, timer] of activeTimers) {
    clearTimeout(timer);
  }
  activeTimers.clear();

  const openRounds = await db
    .select({ id: roundsTable.id })
    .from(roundsTable)
    .where(eq(roundsTable.status, "OPEN"));

  for (const round of openRounds) {
    const matches = await db
      .select({ matchDate: matchesTable.matchDate })
      .from(matchesTable)
      .where(eq(matchesTable.roundId, round.id));

    const timestamps = matches
      .map(m => (m.matchDate ? new Date(m.matchDate).getTime() : NaN))
      .filter(t => !isNaN(t));

    if (timestamps.length === 0) continue;

    const deadline = Math.min(...timestamps) - 3_600_000;
    const msUntilDeadline = deadline - Date.now();

    if (msUntilDeadline <= 0) {
      logger.info({ roundId: round.id }, "Round deadline already passed — locking now");
      await lockRound(round.id);
    } else {
      logger.info({ roundId: round.id, msUntilDeadline }, "Scheduled auto-lock for round");
      const timer = setTimeout(() => lockRound(round.id), msUntilDeadline);
      activeTimers.set(round.id, timer);
    }
  }
}
