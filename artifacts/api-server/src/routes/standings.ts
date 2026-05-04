import { Router, type IRouter } from "express";
import { db, leagueStandingsTable } from "@workspace/db";
import { eq, asc } from "drizzle-orm";
import { GetStandingsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/standings", async (_req, res): Promise<void> => {
  const [upper, lower] = await Promise.all([
    db
      .select()
      .from(leagueStandingsTable)
      .where(eq(leagueStandingsTable.group, "upper"))
      .orderBy(asc(leagueStandingsTable.position)),
    db
      .select()
      .from(leagueStandingsTable)
      .where(eq(leagueStandingsTable.group, "lower"))
      .orderBy(asc(leagueStandingsTable.position)),
  ]);

  const toRow = (r: typeof upper[number]) => ({
    position: r.position,
    teamName: r.teamName,
    teamNameHe: r.teamNameHe,
    played: r.played,
    won: r.won,
    drawn: r.drawn,
    lost: r.lost,
    goalDifference: r.goalDifference,
    points: r.points,
    form: r.form ?? null,
  });

  const scrapedAt = upper[0]?.scrapedAt ?? lower[0]?.scrapedAt ?? null;

  res.json(
    GetStandingsResponse.parse({
      upper: upper.map(toRow),
      lower: lower.map(toRow),
      scrapedAt: scrapedAt ? scrapedAt.toISOString() : null,
    })
  );
});

export default router;
