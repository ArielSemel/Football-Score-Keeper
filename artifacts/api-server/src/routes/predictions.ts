import { Router, type IRouter } from "express";
import { db, predictionsTable, matchesTable, roundsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { SavePredictionsBody, SavePredictionsResponse } from "@workspace/api-zod";
import { requireAuth, type AuthPayload } from "../middlewares/auth";
import type { Request } from "express";

const router: IRouter = Router();

router.post("/predictions", requireAuth, async (req, res): Promise<void> => {
  const user = (req as Request & { user: AuthPayload }).user;
  if (user.isAdmin) {
    res.status(403).json({ error: "מנהל אינו יכול לשלוח ניחושים" });
    return;
  }
  const parsed = SavePredictionsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }

  const [currentRound] = await db.select().from(roundsTable).where(eq(roundsTable.isCurrent, true));
  if (!currentRound || currentRound.status === "FINISHED") {
    res.status(400).json({ error: "המחזור הסתיים" });
    return;
  }

  const matches = await db.select().from(matchesTable).where(eq(matchesTable.roundId, currentRound.id));
  const matchMap = new Map(matches.map(m => [m.id, m]));

  for (const p of parsed.data.predictions) {
    const match = matchMap.get(p.matchId);
    if (!match) {
      res.status(400).json({ error: "מזהה משחק לא תקין" });
      return;
    }
    const effectiveLocked = currentRound.status === "LOCKED" || match.matchStatus === "LOCKED";
    if (effectiveLocked) {
      res.status(400).json({ error: "הניחוש למשחק זה נעול" });
      return;
    }
  }

  for (const pred of parsed.data.predictions) {
    const existing = await db
      .select()
      .from(predictionsTable)
      .where(and(eq(predictionsTable.userId, user.userId), eq(predictionsTable.matchId, pred.matchId)));

    if (existing.length > 0) {
      await db
        .update(predictionsTable)
        .set({ predictedHome: pred.predictedHome, predictedAway: pred.predictedAway })
        .where(and(eq(predictionsTable.userId, user.userId), eq(predictionsTable.matchId, pred.matchId)));
    } else {
      await db.insert(predictionsTable).values({
        userId: user.userId,
        matchId: pred.matchId,
        predictedHome: pred.predictedHome,
        predictedAway: pred.predictedAway,
      });
    }
  }

  res.json(SavePredictionsResponse.parse({ success: true, message: "הניחוש נשמר" }));
});

export default router;
