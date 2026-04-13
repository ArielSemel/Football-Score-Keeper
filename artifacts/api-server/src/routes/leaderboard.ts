import { Router, type IRouter } from "express";
import { db, usersTable, pointsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { GetLeaderboardResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/leaderboard", async (_req, res): Promise<void> => {
  const users = await db.select().from(usersTable);
  const points = await db.select().from(pointsTable);

  const entries = users
    .filter(u => !u.isAdmin)
    .map(u => {
      const p = points.find(pt => pt.userId === u.id);
      return { userId: u.id, username: u.username, totalPoints: p?.totalPoints ?? 0 };
    })
    .sort((a, b) => b.totalPoints - a.totalPoints)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));

  res.json(GetLeaderboardResponse.parse({ entries }));
});

export default router;
