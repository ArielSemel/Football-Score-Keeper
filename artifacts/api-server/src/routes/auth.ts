import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable, pointsTable, loginLogsTable, settingsTable, inviteCodesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  RegisterBody,
  RegisterResponse,
  LoginBody,
  LoginResponse,
  GetMeResponse,
} from "@workspace/api-zod";
import { signToken, requireAuth, type AuthPayload } from "../middlewares/auth";
import type { Request } from "express";

const DEFAULT_INVITE_CODE = process.env.INVITE_CODE ?? "playoff2025";

async function isValidInviteCode(code: string): Promise<boolean> {
  const activeCodes = await db
    .select()
    .from(inviteCodesTable)
    .where(eq(inviteCodesTable.isActive, true));

  if (activeCodes.length > 0) {
    return activeCodes.some(row => row.code === code);
  }

  const [row] = await db.select().from(settingsTable).where(eq(settingsTable.key, "invite_code"));
  const legacyCode = row?.value ?? DEFAULT_INVITE_CODE;
  return code === legacyCode;
}

const router: IRouter = Router();

router.post("/auth/register", async (req, res): Promise<void> => {
  const parsed = RegisterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const { username, password, inviteCode } = parsed.data;

  const valid = await isValidInviteCode(inviteCode ?? "");
  if (!valid) {
    res.status(400).json({ error: "קוד הצטרפות שגוי" });
    return;
  }

  const existing = await db.select().from(usersTable).where(eq(usersTable.username, username));
  if (existing.length > 0) {
    res.status(400).json({ error: "שם המשתמש כבר קיים" });
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const [user] = await db.insert(usersTable).values({ username, password: hashedPassword }).returning();

  await db.insert(pointsTable).values({ userId: user.id, totalPoints: 0 });

  const token = signToken({ userId: user.id, username: user.username, isAdmin: false });
  res.json(RegisterResponse.parse({ token, userId: user.id, username: user.username, isAdmin: false }));
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const { username, password } = parsed.data;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.username, username));
  if (!user) {
    res.status(401).json({ error: "שם משתמש לא קיים", field: "username" });
    return;
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    res.status(401).json({ error: "סיסמה שגויה", field: "password" });
    return;
  }

  const userAgent = req.headers["user-agent"] ?? null;
  await db.insert(loginLogsTable).values({ userId: user.id, userAgent });

  const token = signToken({ userId: user.id, username: user.username, isAdmin: user.isAdmin });
  res.json(LoginResponse.parse({ token, userId: user.id, username: user.username, isAdmin: user.isAdmin }));
});

router.get("/auth/me", requireAuth, async (req, res): Promise<void> => {
  const user = (req as Request & { user: AuthPayload }).user;
  res.json(GetMeResponse.parse({ id: user.userId, username: user.username, isAdmin: user.isAdmin }));
});

export default router;
