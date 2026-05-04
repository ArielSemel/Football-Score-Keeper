/**
 * Standings scraper for Israeli Premier League (ליגת העל).
 *
 * Strategy (in order):
 *  1. 365scores JSON API  (webws.365scores.com) — preferred source.
 *     Returns empty competitions[] when the server IP is not geo-allowed (non-Israeli IP).
 *     The code attempts it anyway; real data will be used if available.
 *  2. thesportsdb.com     — reliable fallback (no geo-restriction, free tier key "3").
 *
 * Data is persisted in `league_standings` via an atomic DB transaction so that
 * previously saved rows survive a failed refresh cycle.
 */

import { db, leagueStandingsTable } from "@workspace/db";
import { logger } from "./logger";

const SPORTS_SCORES_COMPETITION_ID = 4754;
const SPORTSDB_LEAGUE_ID = "4644";
const SPORTSDB_SEASONS = ["2025-2026", "2024-2025"];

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

interface NormalisedRow {
  group: "upper" | "lower";
  position: number;
  teamName: string;
  teamNameHe: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalDifference: number;
  points: number;
  form: string | null;
}

function toHe(name: string): string {
  return TEAM_NAME_HE[name] ?? name;
}

/* ─────────────────────────────────────────────
   Source 1: 365scores.com
   ───────────────────────────────────────────── */

interface ScoresStandingRow {
  position?: number;
  competitor?: { name?: string; hebrewName?: string };
  played?: number;
  wins?: number;
  draws?: number;
  losses?: number;
  goalDiff?: number;
  points?: number;
  form?: string;
}

interface ScoresGroup {
  name?: string;
  hebrewName?: string;
  rows?: ScoresStandingRow[];
}

interface ScoresStanding {
  groups?: ScoresGroup[];
}

interface ScoresCompetition {
  standings?: ScoresStanding[];
}

interface ScoresApiResponse {
  competitions?: ScoresCompetition[];
}

async function fetchFrom365scores(): Promise<NormalisedRow[] | null> {
  try {
    const url =
      `https://webws.365scores.com/web/standings/` +
      `?appTypeId=5&langId=23&timezoneName=Asia%2FJerusalem` +
      `&userCountryId=6&competitions=${SPORTS_SCORES_COMPETITION_ID}`;

    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
          "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "application/json, text/plain, */*",
        "Accept-Language": "he-IL,he;q=0.9,en-US;q=0.8",
        Origin: "https://www.365scores.com",
        Referer:
          `https://www.365scores.com/he/football/israel-premier-league~${SPORTS_SCORES_COMPETITION_ID}/standings`,
        "sec-fetch-dest": "empty",
        "sec-fetch-mode": "cors",
        "sec-fetch-site": "same-site",
      },
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) {
      logger.warn({ status: res.status }, "standings-scraper: 365scores non-OK");
      return null;
    }

    const json = (await res.json()) as ScoresApiResponse;
    const competitions = json.competitions ?? [];

    if (competitions.length === 0) {
      logger.info(
        "standings-scraper: 365scores returned no competitions (geo-restricted IP); using fallback"
      );
      return null;
    }

    const rows: NormalisedRow[] = [];

    for (const comp of competitions) {
      for (const standing of comp.standings ?? []) {
        for (const group of standing.groups ?? []) {
          const groupNameRaw = (group.name ?? group.hebrewName ?? "").toLowerCase();
          const isUpper =
            groupNameRaw.includes("upper") ||
            groupNameRaw.includes("championship") ||
            groupNameRaw.includes("champions") ||
            groupNameRaw.includes("top") ||
            groupNameRaw.includes("עליון");

          const groupKey: "upper" | "lower" = isUpper ? "upper" : "lower";

          for (const r of group.rows ?? []) {
            rows.push({
              group: groupKey,
              position: r.position ?? 0,
              teamName: r.competitor?.name ?? "",
              teamNameHe: r.competitor?.hebrewName ?? toHe(r.competitor?.name ?? ""),
              played: r.played ?? 0,
              won: r.wins ?? 0,
              drawn: r.draws ?? 0,
              lost: r.losses ?? 0,
              goalDifference: r.goalDiff ?? 0,
              points: r.points ?? 0,
              form: r.form ?? null,
            });
          }
        }
      }
    }

    if (rows.length === 0) {
      logger.warn("standings-scraper: 365scores returned competitions but no rows");
      return null;
    }

    logger.info({ count: rows.length }, "standings-scraper: fetched from 365scores");
    return rows;
  } catch (err) {
    logger.warn({ err }, "standings-scraper: 365scores fetch failed");
    return null;
  }
}

/* ─────────────────────────────────────────────
   Source 2: thesportsdb.com (fallback)
   ───────────────────────────────────────────── */

const UPPER_KEYWORDS = [
  "champion", "uefa", "conference", "europa", "league",
  "qualification", "title", "top", "upper", "championship",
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
  return UPPER_KEYWORDS.some(k => desc.toLowerCase().includes(k));
}

async function fetchFromSportsDb(): Promise<NormalisedRow[] | null> {
  for (const season of SPORTSDB_SEASONS) {
    try {
      const res = await fetch(
        `https://www.thesportsdb.com/api/v1/json/3/lookuptable.php?l=${SPORTSDB_LEAGUE_ID}&s=${season}`,
        {
          headers: { "User-Agent": "football-predictions-app/1.0" },
          signal: AbortSignal.timeout(15000),
        }
      );
      if (!res.ok) continue;

      const json = (await res.json()) as { table?: SportsDbRow[] };
      const table = json.table;
      if (!table || table.length === 0) continue;

      const hasGroups = table.some(r => isUpperPlayoff(r.strDescription));

      let upperRows: SportsDbRow[];
      let lowerRows: SportsDbRow[];

      if (hasGroups) {
        upperRows = table.filter(r => isUpperPlayoff(r.strDescription));
        lowerRows = table.filter(r => !isUpperPlayoff(r.strDescription));
      } else {
        const sorted = [...table].sort((a, b) => parseInt(a.intRank) - parseInt(b.intRank));
        const mid = Math.ceil(sorted.length / 2);
        upperRows = sorted.slice(0, mid);
        lowerRows = sorted.slice(mid);
      }

      logger.info({ season, count: table.length }, "standings-scraper: fetched from thesportsdb");

      return [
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
    } catch (err) {
      logger.warn({ season, err }, "standings-scraper: thesportsdb fetch failed, trying next season");
    }
  }
  return null;
}

/* ─────────────────────────────────────────────
   Main scrape + persist
   ───────────────────────────────────────────── */

export async function scrapeStandings(): Promise<void> {
  logger.info("standings-scraper: starting");

  const rows =
    (await fetchFrom365scores()) ??
    (await fetchFromSportsDb());

  if (!rows || rows.length === 0) {
    logger.warn("standings-scraper: no data from any source — keeping existing DB rows");
    return;
  }

  const upper = rows.filter(r => r.group === "upper");
  const lower = rows.filter(r => r.group === "lower");

  await db.transaction(async (tx) => {
    await tx.delete(leagueStandingsTable);
    await tx.insert(leagueStandingsTable).values(rows);
  });

  logger.info({ upper: upper.length, lower: lower.length }, "standings-scraper: done");
}

/* ─────────────────────────────────────────────
   Hourly cron
   ───────────────────────────────────────────── */

export function startStandingsCron(): void {
  scrapeStandings().catch(err =>
    logger.error({ err }, "standings-scraper: initial fetch failed")
  );

  const scheduleNext = () => {
    const now = new Date();
    const nextHour = new Date(now);
    nextHour.setHours(nextHour.getHours() + 1, 0, 0, 0);
    const delay = nextHour.getTime() - now.getTime();
    setTimeout(() => {
      scrapeStandings().catch(err =>
        logger.error({ err }, "standings-scraper: hourly fetch failed")
      );
      scheduleNext();
    }, delay);
    logger.info({ nextRun: nextHour.toISOString() }, "standings-scraper: next run scheduled");
  };

  scheduleNext();
}
