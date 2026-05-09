import app from "./app";
import { logger } from "./lib/logger";
import { db, leagueStandingsTable } from "@workspace/db";
import { count } from "drizzle-orm";
import { scheduleAutoLock } from "./lib/autoLock";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

async function seedStandingsIfEmpty() {
  const [{ value }] = await db.select({ value: count() }).from(leagueStandingsTable);
  if (value > 0) return;

  logger.info("Seeding league standings...");
  await db.insert(leagueStandingsTable).values([
    { group: "upper", position: 1, teamName: "בית\"ר ירושלים", teamNameHe: "בית\"ר ירושלים", played: 30, won: 20, drawn: 7, lost: 3, goalDifference: 39, points: 67 },
    { group: "upper", position: 2, teamName: "הפועל ב\"ש", teamNameHe: "הפועל ב\"ש", played: 30, won: 20, drawn: 6, lost: 4, goalDifference: 37, points: 66 },
    { group: "upper", position: 3, teamName: "מכבי ת\"א", teamNameHe: "מכבי ת\"א", played: 30, won: 17, drawn: 7, lost: 6, goalDifference: 25, points: 58 },
    { group: "upper", position: 4, teamName: "הפועל ת\"א", teamNameHe: "הפועל ת\"א", played: 30, won: 17, drawn: 6, lost: 7, goalDifference: 22, points: 55 },
    { group: "upper", position: 5, teamName: "מכבי חיפה", teamNameHe: "מכבי חיפה", played: 30, won: 12, drawn: 9, lost: 9, goalDifference: 14, points: 45 },
    { group: "upper", position: 6, teamName: "הפועל פ\"ת", teamNameHe: "הפועל פ\"ת", played: 30, won: 9, drawn: 10, lost: 11, goalDifference: -2, points: 37 },
    { group: "lower", position: 1, teamName: "מכבי נתניה", teamNameHe: "מכבי נתניה", played: 29, won: 12, drawn: 5, lost: 12, goalDifference: -7, points: 41 },
    { group: "lower", position: 2, teamName: "עירוני ק\"ש", teamNameHe: "עירוני ק\"ש", played: 30, won: 10, drawn: 6, lost: 14, goalDifference: -6, points: 36 },
    { group: "lower", position: 3, teamName: "בני סכנין", teamNameHe: "בני סכנין", played: 29, won: 8, drawn: 10, lost: 11, goalDifference: -11, points: 34 },
    { group: "lower", position: 4, teamName: "עירוני טבריה", teamNameHe: "עירוני טבריה", played: 30, won: 9, drawn: 8, lost: 13, goalDifference: -15, points: 27 },
    { group: "lower", position: 5, teamName: "הפועל חיפה", teamNameHe: "הפועל חיפה", played: 30, won: 6, drawn: 9, lost: 15, goalDifference: -16, points: 27 },
    { group: "lower", position: 6, teamName: "הפועל ירושלים", teamNameHe: "הפועל ירושלים", played: 29, won: 5, drawn: 10, lost: 14, goalDifference: -16, points: 25 },
    { group: "lower", position: 7, teamName: "מ.ס אשדוד", teamNameHe: "מ.ס אשדוד", played: 30, won: 5, drawn: 10, lost: 15, goalDifference: -23, points: 25 },
    { group: "lower", position: 8, teamName: "בני ריינה", teamNameHe: "בני ריינה", played: 29, won: 5, drawn: 3, lost: 21, goalDifference: -41, points: 18 },
  ]);
  logger.info("League standings seeded successfully.");
}

app.listen(port, async (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");

  try {
    await seedStandingsIfEmpty();
  } catch (e) {
    logger.error({ err: e }, "Failed to seed standings");
  }

  try {
    await scheduleAutoLock();
    logger.info("Auto-lock scheduler initialized");
  } catch (e) {
    logger.error({ err: e }, "Failed to initialize auto-lock scheduler");
  }
});
