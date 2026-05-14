import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable, roundsTable, matchesTable, predictionsTable, pointsTable, loginLogsTable, settingsTable, inviteCodesTable, leagueStandingsTable } from "@workspace/db";
import { eq, and, desc, asc, inArray } from "drizzle-orm";
import {
  AdminLoginBody,
  AdminLoginResponse,
  AdminCreateRoundBody,
  AdminUpdateRoundParams,
  AdminUpdateRoundBody,
  AdminDeleteRoundParams,
  AdminGetMatchesParams,
  AdminCreateMatchParams,
  AdminCreateMatchBody,
  AdminUpdateMatchParams,
  AdminUpdateMatchBody,
  AdminDeleteMatchParams,
  AdminSetMatchResultParams,
  AdminSetMatchResultBody,
  AdminSetMatchStatusParams,
  AdminSetMatchStatusBody,
  AdminDeleteUserParams,
  AdminGetRoundsResponse,
  AdminGetMatchesResponse,
  AdminGetUsersResponse,
} from "@workspace/api-zod";
import { signToken, requireAdmin, type AuthPayload } from "../middlewares/auth";
import { scheduleAutoLock, scheduleMatchLock, cancelMatchLock } from "../lib/autoLock";
import type { Request } from "express";

const router: IRouter = Router();

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "admin123";

router.post("/admin/login", async (req, res): Promise<void> => {
  const parsed = AdminLoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const { password } = parsed.data;
  if (password !== ADMIN_PASSWORD) {
    res.status(401).json({ error: "סיסמת מנהל שגויה" });
    return;
  }
  const token = signToken({ userId: 0, username: "admin", isAdmin: true });
  res.json(AdminLoginResponse.parse({ token, userId: 0, username: "admin", isAdmin: true }));
});

router.get("/admin/rounds", requireAdmin, async (_req, res): Promise<void> => {
  const rounds = await db.select().from(roundsTable).orderBy(desc(roundsTable.number));
  res.json(AdminGetRoundsResponse.parse(rounds.map(r => ({
    id: r.id,
    number: r.number,
    isCurrent: r.isCurrent,
    status: r.status,
    isGolden: r.isGolden,
  }))));
});

router.post("/admin/rounds", requireAdmin, async (req, res): Promise<void> => {
  const parsed = AdminCreateRoundBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const [round] = await db.insert(roundsTable).values({ number: parsed.data.number, isGolden: parsed.data.isGolden ?? false }).returning();
  res.json({ id: round.id, number: round.number, isCurrent: round.isCurrent, status: round.status, isGolden: round.isGolden });
});

router.patch("/admin/rounds/:roundId", requireAdmin, async (req, res): Promise<void> => {
  const params = AdminUpdateRoundParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  const body = AdminUpdateRoundBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }

  const { roundId } = params.data;
  const { isCurrent, status, isGolden } = body.data;

  if (isCurrent === true) {
    await db.update(roundsTable).set({ isCurrent: false });
  }

  const updateData: Record<string, unknown> = {};
  if (status !== undefined) updateData.status = status;
  if (isCurrent !== undefined) updateData.isCurrent = isCurrent;
  if (isGolden !== undefined) updateData.isGolden = isGolden;

  const [round] = await db.update(roundsTable).set(updateData).where(eq(roundsTable.id, roundId)).returning();
  if (!round) {
    res.status(404).json({ error: "Round not found" });
    return;
  }

  if (status === "FINISHED") {
    await recalculateAllPoints();
  }

  if (status === "OPEN") {
    await db.update(matchesTable).set({ matchStatus: "OPEN" }).where(eq(matchesTable.roundId, roundId));
  } else if (status === "LOCKED") {
    await db.update(matchesTable).set({ matchStatus: "LOCKED" }).where(eq(matchesTable.roundId, roundId));
  }

  if (status !== undefined) {
    scheduleAutoLock().catch(err => req.log.error({ err }, "scheduleAutoLock failed after round status change"));
  }

  res.json({ id: round.id, number: round.number, isCurrent: round.isCurrent, status: round.status, isGolden: round.isGolden });
});

router.post("/admin/rounds/:roundId/extend", requireAdmin, async (req, res): Promise<void> => {
  const roundId = parseInt(String(req.params.roundId));
  if (isNaN(roundId)) {
    res.status(400).json({ error: "Invalid roundId" });
    return;
  }
  const minutes = parseInt(req.body?.minutes ?? "60");
  if (isNaN(minutes) || minutes < 1 || minutes > 1440) {
    res.status(400).json({ error: "minutes must be between 1 and 1440" });
    return;
  }
  const overrideUntil = new Date(Date.now() + minutes * 60 * 1000);
  const [round] = await db
    .update(roundsTable)
    .set({ status: "OPEN", lockOverrideUntil: overrideUntil })
    .where(eq(roundsTable.id, roundId))
    .returning();
  if (!round) {
    res.status(404).json({ error: "Round not found" });
    return;
  }
  res.json({ id: round.id, status: round.status, lockOverrideUntil: round.lockOverrideUntil });
});

router.delete("/admin/rounds/:roundId", requireAdmin, async (req, res): Promise<void> => {
  const params = AdminDeleteRoundParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  await db.delete(roundsTable).where(eq(roundsTable.id, params.data.roundId));
  res.json({ success: true, message: "Round deleted" });
});

router.get("/admin/rounds/:roundId/matches", requireAdmin, async (req, res): Promise<void> => {
  const params = AdminGetMatchesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  const matches = await db.select().from(matchesTable).where(eq(matchesTable.roundId, params.data.roundId)).orderBy(asc(matchesTable.id));
  res.json(AdminGetMatchesResponse.parse(matches.map(m => ({
    id: m.id,
    roundId: m.roundId,
    homeTeam: m.homeTeam,
    awayTeam: m.awayTeam,
    homeLogoUrl: m.homeLogoUrl ?? null,
    awayLogoUrl: m.awayLogoUrl ?? null,
    matchDate: m.matchDate ?? null,
    homeScore: m.homeScore ?? null,
    awayScore: m.awayScore ?? null,
    matchStatus: (m.matchStatus ?? "OPEN") as "OPEN" | "LOCKED",
  }))));
});

router.post("/admin/rounds/:roundId/matches", requireAdmin, async (req, res): Promise<void> => {
  const params = AdminCreateMatchParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  const body = AdminCreateMatchBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const [match] = await db.insert(matchesTable).values({
    roundId: params.data.roundId,
    homeTeam: body.data.homeTeam,
    awayTeam: body.data.awayTeam,
    homeLogoUrl: body.data.homeLogoUrl ?? null,
    awayLogoUrl: body.data.awayLogoUrl ?? null,
    matchDate: body.data.matchDate ?? null,
  }).returning();

  scheduleMatchLock(match.id, match.matchDate ?? null).catch(
    err => req.log.error({ err }, "scheduleMatchLock failed after match create")
  );

  res.json({
    id: match.id,
    roundId: match.roundId,
    homeTeam: match.homeTeam,
    awayTeam: match.awayTeam,
    homeLogoUrl: match.homeLogoUrl ?? null,
    awayLogoUrl: match.awayLogoUrl ?? null,
    matchDate: match.matchDate ?? null,
    homeScore: match.homeScore ?? null,
    awayScore: match.awayScore ?? null,
  });
});

router.patch("/admin/matches/:matchId", requireAdmin, async (req, res): Promise<void> => {
  const params = AdminUpdateMatchParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  const body = AdminUpdateMatchBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const updateData: Record<string, unknown> = {};
  if (body.data.homeTeam !== undefined) updateData.homeTeam = body.data.homeTeam;
  if (body.data.awayTeam !== undefined) updateData.awayTeam = body.data.awayTeam;
  if (body.data.homeLogoUrl !== undefined) updateData.homeLogoUrl = body.data.homeLogoUrl;
  if (body.data.awayLogoUrl !== undefined) updateData.awayLogoUrl = body.data.awayLogoUrl;
  if (body.data.matchDate !== undefined) updateData.matchDate = body.data.matchDate;

  const [match] = await db.update(matchesTable).set(updateData).where(eq(matchesTable.id, params.data.matchId)).returning();
  if (!match) {
    res.status(404).json({ error: "Match not found" });
    return;
  }

  if (body.data.matchDate !== undefined) {
    scheduleMatchLock(match.id, match.matchDate ?? null).catch(
      err => req.log.error({ err }, "scheduleMatchLock failed after match date update")
    );
  }

  res.json({
    id: match.id,
    roundId: match.roundId,
    homeTeam: match.homeTeam,
    awayTeam: match.awayTeam,
    homeLogoUrl: match.homeLogoUrl ?? null,
    awayLogoUrl: match.awayLogoUrl ?? null,
    matchDate: match.matchDate ?? null,
    homeScore: match.homeScore ?? null,
    awayScore: match.awayScore ?? null,
  });
});

router.delete("/admin/matches/:matchId", requireAdmin, async (req, res): Promise<void> => {
  const params = AdminDeleteMatchParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  cancelMatchLock(params.data.matchId);
  await db.delete(matchesTable).where(eq(matchesTable.id, params.data.matchId));
  res.json({ success: true, message: "Match deleted" });
});

router.patch("/admin/matches/:matchId/status", requireAdmin, async (req, res): Promise<void> => {
  const params = AdminSetMatchStatusParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  const body = AdminSetMatchStatusBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }

  const [match] = await db
    .update(matchesTable)
    .set({ matchStatus: body.data.matchStatus })
    .where(eq(matchesTable.id, params.data.matchId))
    .returning();

  if (!match) {
    res.status(404).json({ error: "Match not found" });
    return;
  }

  if (body.data.matchStatus === "OPEN") {
    await db
      .update(roundsTable)
      .set({ status: "OPEN" })
      .where(and(eq(roundsTable.id, match.roundId), eq(roundsTable.status, "LOCKED")));
  } else {
    const allMatches = await db
      .select({ matchStatus: matchesTable.matchStatus })
      .from(matchesTable)
      .where(eq(matchesTable.roundId, match.roundId));
    const allLocked = allMatches.every(m => m.matchStatus === "LOCKED");
    if (allLocked) {
      await db
        .update(roundsTable)
        .set({ status: "LOCKED" })
        .where(and(eq(roundsTable.id, match.roundId), eq(roundsTable.status, "OPEN")));
    }
  }

  res.json({ id: match.id, matchStatus: match.matchStatus });
});

router.post("/admin/matches/:matchId/result", requireAdmin, async (req, res): Promise<void> => {
  const params = AdminSetMatchResultParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  const body = AdminSetMatchResultBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }

  const [match] = await db.select().from(matchesTable).where(eq(matchesTable.id, params.data.matchId));
  if (!match) {
    res.status(404).json({ error: "Match not found" });
    return;
  }

  const [round] = await db.select().from(roundsTable).where(eq(roundsTable.id, match.roundId));
  if (!round || round.status !== "LOCKED") {
    res.status(400).json({ error: "ניתן להזין תוצאות רק כאשר המחזור נעול" });
    return;
  }

  await db.update(matchesTable)
    .set({ homeScore: body.data.homeScore, awayScore: body.data.awayScore })
    .where(eq(matchesTable.id, params.data.matchId));

  res.json({ success: true, message: "Result saved" });
});

router.get("/admin/users", requireAdmin, async (_req, res): Promise<void> => {
  const users = await db.select().from(usersTable).where(eq(usersTable.isAdmin, false));
  const points = await db.select().from(pointsTable);
  const result = users.map(u => {
    const p = points.find(pt => pt.userId === u.id);
    return { id: u.id, username: u.username, totalPoints: p?.totalPoints ?? 0 };
  });
  res.json(AdminGetUsersResponse.parse(result));
});

router.delete("/admin/users/:userId", requireAdmin, async (req, res): Promise<void> => {
  const params = AdminDeleteUserParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  await db.delete(usersTable).where(eq(usersTable.id, params.data.userId));
  res.json({ success: true, message: "User deleted" });
});

router.patch("/admin/users/:userId/password", requireAdmin, async (req, res): Promise<void> => {
  const userId = parseInt(String(req.params.userId));
  if (isNaN(userId)) {
    res.status(400).json({ error: "Invalid user ID" });
    return;
  }
  const { newPassword } = req.body;
  if (!newPassword || typeof newPassword !== "string" || newPassword.length < 4) {
    res.status(400).json({ error: "סיסמה חייבת להכיל לפחות 4 תווים" });
    return;
  }
  const hashed = await bcrypt.hash(newPassword, 10);
  await db.update(usersTable).set({ password: hashed }).where(eq(usersTable.id, userId));
  res.json({ success: true, message: "Password reset" });
});

router.patch("/admin/users/:userId/username", requireAdmin, async (req, res): Promise<void> => {
  const userId = parseInt(String(req.params.userId));
  if (isNaN(userId)) {
    res.status(400).json({ error: "Invalid user ID" });
    return;
  }
  const { newUsername } = req.body;
  if (!newUsername || typeof newUsername !== "string" || newUsername.trim().length < 2) {
    res.status(400).json({ error: "שם משתמש חייב להכיל לפחות 2 תווים" });
    return;
  }
  const trimmed = newUsername.trim();
  const existing = await db.select().from(usersTable).where(eq(usersTable.username, trimmed));
  if (existing.length > 0 && existing[0].id !== userId) {
    res.status(409).json({ error: "שם המשתמש כבר תפוס" });
    return;
  }
  const [updated] = await db.update(usersTable).set({ username: trimmed }).where(eq(usersTable.id, userId)).returning();
  if (!updated) {
    res.status(404).json({ error: "משתמש לא נמצא" });
    return;
  }
  res.json({ success: true, username: updated.username });
});

router.post("/admin/reset/predictions", requireAdmin, async (_req, res): Promise<void> => {
  await db.delete(predictionsTable);
  await db.update(pointsTable).set({ totalPoints: 0 });
  res.json({ success: true, message: "Season reset" });
});

router.post("/admin/reset/full", requireAdmin, async (_req, res): Promise<void> => {
  await db.delete(predictionsTable);
  await db.delete(pointsTable);
  await db.delete(loginLogsTable);
  await db.delete(usersTable);
  await db.delete(matchesTable);
  await db.delete(roundsTable);
  res.json({ success: true, message: "Full reset done" });
});

router.get("/admin/users/:userId/login-logs", requireAdmin, async (req, res): Promise<void> => {
  const userId = parseInt(String(req.params.userId));
  if (isNaN(userId)) { res.status(400).json({ error: "Invalid userId" }); return; }
  const logs = await db
    .select()
    .from(loginLogsTable)
    .where(eq(loginLogsTable.userId, userId))
    .orderBy(desc(loginLogsTable.loginAt));
  res.json(logs.map(l => ({ id: l.id, loginAt: l.loginAt, userAgent: l.userAgent ?? null })));
});

router.get("/admin/rounds/:roundId/predictions", requireAdmin, async (req, res): Promise<void> => {
  const roundId = parseInt(String(req.params.roundId));
  if (isNaN(roundId)) { res.status(400).json({ error: "Invalid roundId" }); return; }

  const matches = await db.select().from(matchesTable).where(eq(matchesTable.roundId, roundId)).orderBy(asc(matchesTable.id));
  const users = await db.select({ id: usersTable.id, username: usersTable.username }).from(usersTable).where(eq(usersTable.isAdmin, false)).orderBy(asc(usersTable.id));
  const matchIds = matches.map(m => m.id);
  const allPreds = matchIds.length > 0
    ? await db.select().from(predictionsTable).where(inArray(predictionsTable.matchId, matchIds))
    : [];

  const predsByUser = users.map(u => ({
    userId: u.id,
    username: u.username,
    predictions: matches.map(m => {
      const p = allPreds.find(p => p.userId === u.id && p.matchId === m.id);
      return {
        matchId: m.id,
        homeTeam: m.homeTeam,
        awayTeam: m.awayTeam,
        homeScore: m.homeScore ?? null,
        awayScore: m.awayScore ?? null,
        predictedHome: p?.predictedHome ?? null,
        predictedAway: p?.predictedAway ?? null,
      };
    }),
  }));

  res.json({ matches: matches.map(m => ({ id: m.id, homeTeam: m.homeTeam, awayTeam: m.awayTeam, homeScore: m.homeScore ?? null, awayScore: m.awayScore ?? null })), users: predsByUser });
});

async function recalculateAllPoints(): Promise<void> {
  const finishedMatches = await db
    .select()
    .from(matchesTable)
    .where(and(
      eq(matchesTable.homeScore, matchesTable.homeScore),
    ));

  const allRounds = await db.select().from(roundsTable);
  const roundMap = new Map(allRounds.map(r => [r.id, r]));

  const allPredictions = await db.select().from(predictionsTable);
  const users = await db.select().from(usersTable).where(eq(usersTable.isAdmin, false));

  for (const user of users) {
    let totalPoints = 0;
    const userPreds = allPredictions.filter(p => p.userId === user.id);

    for (const pred of userPreds) {
      const match = finishedMatches.find(m => m.id === pred.matchId && m.homeScore != null && m.awayScore != null);
      if (!match || match.homeScore == null || match.awayScore == null) continue;

      const round = roundMap.get(match.roundId);
      const multiplier = round?.isGolden ? 2 : 1;

      if (pred.predictedHome === match.homeScore && pred.predictedAway === match.awayScore) {
        totalPoints += 3 * multiplier;
      } else {
        const predWinner = pred.predictedHome > pred.predictedAway ? "home" :
          pred.predictedHome < pred.predictedAway ? "away" : "draw";
        const actualWinner = match.homeScore > match.awayScore ? "home" :
          match.homeScore < match.awayScore ? "away" : "draw";
        if (predWinner === actualWinner) totalPoints += 1 * multiplier;
      }
    }

    const existing = await db.select().from(pointsTable).where(eq(pointsTable.userId, user.id));
    if (existing.length > 0) {
      await db.update(pointsTable).set({ totalPoints, updatedAt: new Date() }).where(eq(pointsTable.userId, user.id));
    } else {
      await db.insert(pointsTable).values({ userId: user.id, totalPoints });
    }
  }
}

const DEFAULT_INVITE_CODE = process.env.INVITE_CODE ?? "playoff2025";

router.get("/admin/settings/invite-code", requireAdmin, async (_req, res): Promise<void> => {
  const [row] = await db.select().from(settingsTable).where(eq(settingsTable.key, "invite_code"));
  res.json({ inviteCode: row?.value ?? DEFAULT_INVITE_CODE });
});

router.put("/admin/settings/invite-code", requireAdmin, async (req, res): Promise<void> => {
  const { inviteCode } = req.body;
  if (!inviteCode || typeof inviteCode !== "string" || inviteCode.trim().length < 4) {
    res.status(400).json({ error: "קוד הצטרפות חייב להכיל לפחות 4 תווים" });
    return;
  }
  const trimmed = inviteCode.trim();
  const existing = await db.select().from(settingsTable).where(eq(settingsTable.key, "invite_code"));
  if (existing.length > 0) {
    await db.update(settingsTable).set({ value: trimmed, updatedAt: new Date() }).where(eq(settingsTable.key, "invite_code"));
  } else {
    await db.insert(settingsTable).values({ key: "invite_code", value: trimmed });
  }
  res.json({ inviteCode: trimmed });
});

router.get("/admin/settings/invite-codes", requireAdmin, async (_req, res): Promise<void> => {
  const codes = await db.select().from(inviteCodesTable).orderBy(desc(inviteCodesTable.createdAt));
  res.json(codes.map(c => ({
    id: c.id,
    code: c.code,
    label: c.label,
    isActive: c.isActive,
    createdAt: c.createdAt,
  })));
});

router.post("/admin/settings/invite-codes", requireAdmin, async (req, res): Promise<void> => {
  const { code, label } = req.body;
  if (!code || typeof code !== "string" || code.trim().length < 4) {
    res.status(400).json({ error: "קוד הצטרפות חייב להכיל לפחות 4 תווים" });
    return;
  }
  if (!label || typeof label !== "string" || label.trim().length < 1) {
    res.status(400).json({ error: "יש להזין שם לקוד" });
    return;
  }
  const trimmedCode = code.trim();
  const trimmedLabel = label.trim();

  const existing = await db.select().from(inviteCodesTable).where(eq(inviteCodesTable.code, trimmedCode));
  if (existing.length > 0) {
    res.status(400).json({ error: "קוד זה כבר קיים" });
    return;
  }

  const [created] = await db.insert(inviteCodesTable).values({ code: trimmedCode, label: trimmedLabel }).returning();
  res.json({ id: created.id, code: created.code, label: created.label, isActive: created.isActive, createdAt: created.createdAt });
});

router.delete("/admin/settings/invite-codes/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params.id));
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  await db.delete(inviteCodesTable).where(eq(inviteCodesTable.id, id));
  res.json({ success: true });
});

router.patch("/admin/settings/invite-codes/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params.id));
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const { isActive } = req.body;
  if (typeof isActive !== "boolean") {
    res.status(400).json({ error: "Invalid isActive" });
    return;
  }
  const [updated] = await db.update(inviteCodesTable).set({ isActive }).where(eq(inviteCodesTable.id, id)).returning();
  if (!updated) {
    res.status(404).json({ error: "Code not found" });
    return;
  }
  res.json({ id: updated.id, code: updated.code, label: updated.label, isActive: updated.isActive, createdAt: updated.createdAt });
});

router.get("/admin/standings", requireAdmin, async (_req, res): Promise<void> => {
  const [upper, lower] = await Promise.all([
    db.select().from(leagueStandingsTable).where(eq(leagueStandingsTable.group, "upper")).orderBy(asc(leagueStandingsTable.position)),
    db.select().from(leagueStandingsTable).where(eq(leagueStandingsTable.group, "lower")).orderBy(asc(leagueStandingsTable.position)),
  ]);
  const toRow = (r: typeof upper[number]) => ({
    teamName: r.teamNameHe,
    played: r.played,
    won: r.won,
    drawn: r.drawn,
    lost: r.lost,
    goalDifference: r.goalDifference,
    points: r.points,
  });
  res.json({ upper: upper.map(toRow), lower: lower.map(toRow) });
});

router.post("/admin/seed-standings", requireAdmin, async (_req, res): Promise<void> => {
  const now = new Date();
  const rows = [
    { group: "upper" as const, position: 1, teamName: 'בית"ר ירושלים', teamNameHe: 'בית"ר ירושלים', played: 30, won: 20, drawn: 7, lost: 3, goalDifference: 39, points: 67, form: null, scrapedAt: now },
    { group: "upper" as const, position: 2, teamName: 'הפועל ב"ש', teamNameHe: 'הפועל ב"ש', played: 30, won: 20, drawn: 6, lost: 4, goalDifference: 37, points: 66, form: null, scrapedAt: now },
    { group: "upper" as const, position: 3, teamName: 'מכבי ת"א', teamNameHe: 'מכבי ת"א', played: 30, won: 17, drawn: 7, lost: 6, goalDifference: 25, points: 58, form: null, scrapedAt: now },
    { group: "upper" as const, position: 4, teamName: 'הפועל ת"א', teamNameHe: 'הפועל ת"א', played: 30, won: 17, drawn: 6, lost: 7, goalDifference: 22, points: 55, form: null, scrapedAt: now },
    { group: "upper" as const, position: 5, teamName: "מכבי חיפה", teamNameHe: "מכבי חיפה", played: 30, won: 12, drawn: 9, lost: 9, goalDifference: 14, points: 45, form: null, scrapedAt: now },
    { group: "upper" as const, position: 6, teamName: 'הפועל פ"ת', teamNameHe: 'הפועל פ"ת', played: 30, won: 9, drawn: 10, lost: 11, goalDifference: -2, points: 37, form: null, scrapedAt: now },
    { group: "lower" as const, position: 1, teamName: "מכבי נתניה", teamNameHe: "מכבי נתניה", played: 29, won: 12, drawn: 5, lost: 12, goalDifference: -7, points: 41, form: null, scrapedAt: now },
    { group: "lower" as const, position: 2, teamName: 'עירוני ק"ש', teamNameHe: 'עירוני ק"ש', played: 30, won: 10, drawn: 6, lost: 14, goalDifference: -6, points: 36, form: null, scrapedAt: now },
    { group: "lower" as const, position: 3, teamName: "בני סכנין", teamNameHe: "בני סכנין", played: 29, won: 8, drawn: 10, lost: 11, goalDifference: -11, points: 34, form: null, scrapedAt: now },
    { group: "lower" as const, position: 4, teamName: "עירוני טבריה", teamNameHe: "עירוני טבריה", played: 30, won: 9, drawn: 8, lost: 13, goalDifference: -15, points: 27, form: null, scrapedAt: now },
    { group: "lower" as const, position: 5, teamName: "הפועל חיפה", teamNameHe: "הפועל חיפה", played: 30, won: 6, drawn: 9, lost: 15, goalDifference: -16, points: 27, form: null, scrapedAt: now },
    { group: "lower" as const, position: 6, teamName: "הפועל ירושלים", teamNameHe: "הפועל ירושלים", played: 29, won: 5, drawn: 10, lost: 14, goalDifference: -16, points: 25, form: null, scrapedAt: now },
    { group: "lower" as const, position: 7, teamName: "מ.ס אשדוד", teamNameHe: "מ.ס אשדוד", played: 30, won: 5, drawn: 10, lost: 15, goalDifference: -23, points: 25, form: null, scrapedAt: now },
    { group: "lower" as const, position: 8, teamName: "בני ריינה", teamNameHe: "בני ריינה", played: 29, won: 5, drawn: 3, lost: 21, goalDifference: -41, points: 18, form: null, scrapedAt: now },
  ];
  await db.transaction(async (tx) => {
    await tx.delete(leagueStandingsTable);
    await tx.insert(leagueStandingsTable).values(rows);
  });
  res.json({ success: true, inserted: rows.length });
});

router.put("/admin/standings", requireAdmin, async (req, res): Promise<void> => {
  const { upper, lower } = req.body as {
    upper?: { teamName: string; played: number; won: number; drawn: number; lost: number; goalDifference: number; points: number }[];
    lower?: { teamName: string; played: number; won: number; drawn: number; lost: number; goalDifference: number; points: number }[];
  };
  if (!Array.isArray(upper) || !Array.isArray(lower)) {
    res.status(400).json({ error: "upper and lower must be arrays" });
    return;
  }
  const now = new Date();
  const toInsert = [
    ...upper.map((r, i) => ({
      group: "upper" as const,
      position: i + 1,
      teamName: r.teamName,
      teamNameHe: r.teamName,
      played: r.played ?? 0,
      won: r.won ?? 0,
      drawn: r.drawn ?? 0,
      lost: r.lost ?? 0,
      goalDifference: r.goalDifference ?? 0,
      points: r.points ?? 0,
      form: null,
      scrapedAt: now,
    })),
    ...lower.map((r, i) => ({
      group: "lower" as const,
      position: i + 1,
      teamName: r.teamName,
      teamNameHe: r.teamName,
      played: r.played ?? 0,
      won: r.won ?? 0,
      drawn: r.drawn ?? 0,
      lost: r.lost ?? 0,
      goalDifference: r.goalDifference ?? 0,
      points: r.points ?? 0,
      form: null,
      scrapedAt: now,
    })),
  ];
  await db.transaction(async (tx) => {
    await tx.delete(leagueStandingsTable);
    if (toInsert.length > 0) {
      await tx.insert(leagueStandingsTable).values(toInsert);
    }
  });
  res.json({ success: true, upper: upper.length, lower: lower.length });
});

export default router;
