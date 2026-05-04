import { db, leagueStandingsTable } from "@workspace/db";
import { logger } from "./logger";

const LEAGUE_ID = "4644";
const SEASONS = ["2025-2026", "2024-2025"];

const TEAM_NAME_HE: Record<string, string> = {
  "Hapoel Be'er Sheva": "הפועל באר שבע",
  "Maccabi Tel Aviv": "מכבי תל אביב",
  "Maccabi Haifa": "מכבי חיפה",
  "Beitar Jerusalem": "בית\"ר ירושלים",
  "Hapoel Haifa": "הפועל חיפה",
  "Hapoel Tel Aviv": "הפועל תל אביב",
  "Maccabi Netanya": "מכבי נתניה",
  "Hapoel Ironi Kiryat Shmona": "הפועל אירוני קרית שמונה",
  "Ironi Kiryat Shmona": "אירוני קרית שמונה",
  "Hapoel Jerusalem": "הפועל ירושלים",
  "Bnei Sakhnin": "בני סכנין",
  "Maccabi Petah Tikva": "מכבי פתח תקווה",
  "Ashdod": "אשדוד מ.ס.",
  "MS Ashdod": "אשדוד מ.ס.",
  "Hapoel Afula": "הפועל עפולה",
  "Hapoel Hadera": "הפועל חדרה",
  "Beitar Tel Aviv Ramla": "בית\"ר ת\"א רמלה",
  "Maccabi Bnei Raina": "מכבי בני ריינה",
  "Bnei Yehuda": "בני יהודה",
  "Hapoel Rishon LeZion": "הפועל ראשון לציון",
};

const UPPER_KEYWORDS = [
  "Champion",
  "UEFA",
  "Conference",
  "Europa",
  "League",
  "Qualification",
  "Title",
  "Top",
  "Upper",
  "Championship",
];

interface SportsDbRow {
  intRank: string;
  strTeam: string;
  strDescription: string;
  intPlayed: string;
  intWin: string;
  intDraw: string;
  intLoss: string;
  intGoalDifference: string;
  intPoints: string;
  strForm: string;
}

function isUpperPlayoff(desc: string): boolean {
  if (!desc || desc.trim() === "") return false;
  return UPPER_KEYWORDS.some(k => desc.toLowerCase().includes(k.toLowerCase()));
}

function toHe(name: string): string {
  return TEAM_NAME_HE[name] ?? name;
}

export async function scrapeStandings(): Promise<void> {
  logger.info("standings-scraper: starting");

  let rows: SportsDbRow[] | null = null;

  for (const season of SEASONS) {
    try {
      const res = await fetch(
        `https://www.thesportsdb.com/api/v1/json/3/lookuptable.php?l=${LEAGUE_ID}&s=${season}`,
        {
          headers: { "User-Agent": "football-predictions-app/1.0" },
          signal: AbortSignal.timeout(15000),
        }
      );
      if (!res.ok) continue;
      const json = await res.json() as { table?: SportsDbRow[] };
      if (json.table && json.table.length > 0) {
        rows = json.table;
        logger.info({ season, count: rows.length }, "standings-scraper: fetched");
        break;
      }
    } catch (err) {
      logger.warn({ season, err }, "standings-scraper: fetch failed, trying next season");
    }
  }

  if (!rows || rows.length === 0) {
    logger.warn("standings-scraper: no data available");
    return;
  }

  const hasGroups = rows.some(r => isUpperPlayoff(r.strDescription));

  let upperRows: SportsDbRow[];
  let lowerRows: SportsDbRow[];

  if (hasGroups) {
    upperRows = rows.filter(r => isUpperPlayoff(r.strDescription));
    lowerRows = rows.filter(r => !isUpperPlayoff(r.strDescription));
  } else {
    const sorted = [...rows].sort((a, b) => parseInt(a.intRank) - parseInt(b.intRank));
    const mid = Math.ceil(sorted.length / 2);
    upperRows = sorted.slice(0, mid);
    lowerRows = sorted.slice(mid);
  }

  const toInsert = [
    ...upperRows.map((r, i) => ({
      group: "upper" as const,
      position: i + 1,
      teamName: r.strTeam,
      teamNameHe: toHe(r.strTeam),
      played: parseInt(r.intPlayed) || 0,
      won: parseInt(r.intWin) || 0,
      drawn: parseInt(r.intDraw) || 0,
      lost: parseInt(r.intLoss) || 0,
      goalDifference: parseInt(r.intGoalDifference) || 0,
      points: parseInt(r.intPoints) || 0,
      form: r.strForm ?? null,
    })),
    ...lowerRows.map((r, i) => ({
      group: "lower" as const,
      position: i + 1,
      teamName: r.strTeam,
      teamNameHe: toHe(r.strTeam),
      played: parseInt(r.intPlayed) || 0,
      won: parseInt(r.intWin) || 0,
      drawn: parseInt(r.intDraw) || 0,
      lost: parseInt(r.intLoss) || 0,
      goalDifference: parseInt(r.intGoalDifference) || 0,
      points: parseInt(r.intPoints) || 0,
      form: r.strForm ?? null,
    })),
  ];

  await db.transaction(async (tx) => {
    await tx.delete(leagueStandingsTable);
    if (toInsert.length > 0) {
      await tx.insert(leagueStandingsTable).values(toInsert);
    }
  });

  logger.info({ upper: upperRows.length, lower: lowerRows.length }, "standings-scraper: done");
}

export function startStandingsCron(): void {
  scrapeStandings().catch(err => logger.error({ err }, "standings-scraper: initial fetch failed"));

  const scheduleNext = () => {
    const now = new Date();
    const nextHour = new Date(now);
    nextHour.setHours(nextHour.getHours() + 1, 0, 0, 0);
    const delay = nextHour.getTime() - now.getTime();
    setTimeout(() => {
      scrapeStandings().catch(err => logger.error({ err }, "standings-scraper: hourly fetch failed"));
      scheduleNext();
    }, delay);
    logger.info({ nextRun: nextHour.toISOString() }, "standings-scraper: next run scheduled");
  };

  scheduleNext();
}
