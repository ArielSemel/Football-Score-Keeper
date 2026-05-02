import { pgTable, serial, integer, boolean, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const roundsTable = pgTable("rounds", {
  id: serial("id").primaryKey(),
  number: integer("number").notNull(),
  isCurrent: boolean("is_current").notNull().default(false),
  status: text("status", { enum: ["OPEN", "LOCKED", "FINISHED"] }).notNull().default("OPEN"),
  isGolden: boolean("is_golden").notNull().default(false),
  lockOverrideUntil: timestamp("lock_override_until", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertRoundSchema = createInsertSchema(roundsTable).omit({ id: true, createdAt: true });
export type InsertRound = z.infer<typeof insertRoundSchema>;
export type Round = typeof roundsTable.$inferSelect;
