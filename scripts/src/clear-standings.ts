import { db, leagueStandingsTable } from "@workspace/db";

async function clearStandings() {
  const result = await db.delete(leagueStandingsTable);
  console.log("league_standings cleared — rows deleted:", result.rowCount ?? 0);
  process.exit(0);
}

clearStandings().catch((err) => {
  console.error("Failed to clear standings:", err);
  process.exit(1);
});
