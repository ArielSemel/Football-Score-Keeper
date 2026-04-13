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
  if (!currentRound || currentRound.status !== "OPEN") {
    res.status(400).json({ error: "הניחושים נעולים" });
    return;
  }

  const matchIds = parsed.data.predictions.map(p => p.matchId);
  const matches = await db.select().from(matchesTable).where(eq(matchesTable.roundId, currentRound.id));
  const validMatchIds = new Set(matches.map(m => m.id));

  for (const p of parsed.data.predictions) {
    if (!validMatchIds.has(p.matchId)) {
      res.status(400).json({ error: "Invalid match ID" });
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

  res.json(SavePredictionsResponse.parse({ success: true, message: "הניחושים נשמרו" }));
});

export default router;
