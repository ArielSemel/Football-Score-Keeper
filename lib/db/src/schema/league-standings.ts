import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";

export const leagueStandingsTable = pgTable("league_standings", {
  id: serial("id").primaryKey(),
  group: text("group", { enum: ["upper", "lower"] }).notNull(),
  position: integer("position").notNull(),
  teamName: text("team_name").notNull(),
  teamNameHe: text("team_name_he").notNull(),
  played: integer("played").notNull().default(0),
  won: integer("won").notNull().default(0),
  drawn: integer("drawn").notNull().default(0),
  lost: integer("lost").notNull().default(0),
  goalDifference: integer("goal_difference").notNull().default(0),
  points: integer("points").notNull().default(0),
  form: text("form"),
  scrapedAt: timestamp("scraped_at", { withTimezone: true }).notNull().defaultNow(),
});

export type LeagueStanding = typeof leagueStandingsTable.$inferSelect;
