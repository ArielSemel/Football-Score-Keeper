import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable, pointsTable, loginLogsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  RegisterBody,
  RegisterResponse,
  LoginBody,
  LoginResponse,
  GetMeResponse,
} from "@workspace/api-zod";
import { signToken, requireAuth, type AuthPayload } from "../middlewares/auth";
import type { Request } from "express";

const router: IRouter = Router();

router.post("/auth/register", async (req, res): Promise<void> => {
  const parsed = RegisterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const { username, password } = parsed.data;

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
    res.status(401).json({ error: "שם משתמש או סיסמה שגויים" });
    return;
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    res.status(401).json({ error: "שם משתמש או סיסמה שגויים" });
    return;
  }

  await db.insert(loginLogsTable).values({ userId: user.id });

  const token = signToken({ userId: user.id, username: user.username, isAdmin: user.isAdmin });
  res.json(LoginResponse.parse({ token, userId: user.id, username: user.username, isAdmin: user.isAdmin }));
});

router.get("/auth/me", requireAuth, async (req, res): Promise<void> => {
  const user = (req as Request & { user: AuthPayload }).user;
  res.json(GetMeResponse.parse({ id: user.userId, username: user.username, isAdmin: user.isAdmin }));
});

export default router;
