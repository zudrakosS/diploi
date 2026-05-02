import { Router } from "express";
import { db, usersTable, departmentsTable, actionLogsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import crypto from "crypto";

const router = Router();

const HASH_SALT = "iam-web2a-2026";

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(HASH_SALT + password).digest("hex");
}

function makeToken(userId: number): string {
  return Buffer.from(`${userId}:${Date.now()}:${process.env.SESSION_SECRET || "secret"}`).toString("base64");
}

export const sessions = new Map<string, number>();

async function logAction(userId: number, action: string, details: string | null, ip: string | null) {
  try {
    await db.insert(actionLogsTable).values({ userId, action, details, ip });
    await db.update(usersTable).set({ lastActionAt: new Date() }).where(eq(usersTable.id, userId));
  } catch {}
}

router.post("/auth/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: "Email и пароль обязательны" });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (!user || user.passwordHash !== hashPassword(password)) {
    res.status(401).json({ error: "Неверный email или пароль" });
    return;
  }
  await db.update(usersTable).set({ status: "online", lastLogin: new Date(), lastActionAt: new Date() }).where(eq(usersTable.id, user.id));
  const token = makeToken(user.id);
  sessions.set(token, user.id);
  await logAction(user.id, "Вход в систему", null, req.ip || null);
  let departmentName: string | null = null;
  if (user.departmentId) {
    const [dept] = await db.select().from(departmentsTable).where(eq(departmentsTable.id, user.departmentId)).limit(1);
    departmentName = dept?.name ?? null;
  }
  res.json({
    user: { ...user, passwordHash: undefined, departmentName },
    token,
  });
});

router.post("/auth/register", async (req, res) => {
  const { email, password, fullName, departmentId } = req.body;
  if (!email || !password || !fullName) {
    res.status(400).json({ error: "Email, пароль и имя обязательны" });
    return;
  }
  const existing = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (existing.length > 0) {
    res.status(400).json({ error: "Пользователь с таким email уже существует" });
    return;
  }
  const [user] = await db.insert(usersTable).values({
    email,
    passwordHash: hashPassword(password),
    fullName,
    role: "employee",
    departmentId: departmentId || null,
    status: "online",
    lastLogin: new Date(),
    lastActionAt: new Date(),
  }).returning();
  const token = makeToken(user.id);
  sessions.set(token, user.id);
  await logAction(user.id, "Регистрация в системе", null, req.ip || null);
  res.status(201).json({ user: { ...user, passwordHash: undefined, departmentName: null }, token });
});

router.post("/auth/logout", async (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (token && sessions.has(token)) {
    const userId = sessions.get(token)!;
    sessions.delete(token);
    await db.update(usersTable).set({ status: "offline" }).where(eq(usersTable.id, userId));
    await logAction(userId, "Выход из системы", null, req.ip || null);
  }
  res.json({ message: "Выход выполнен" });
});

router.get("/auth/me", async (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token || !sessions.has(token)) {
    res.status(401).json({ error: "Не авторизован" });
    return;
  }
  const userId = sessions.get(token)!;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  if (!user) {
    res.status(401).json({ error: "Пользователь не найден" });
    return;
  }
  let departmentName: string | null = null;
  if (user.departmentId) {
    const [dept] = await db.select().from(departmentsTable).where(eq(departmentsTable.id, user.departmentId)).limit(1);
    departmentName = dept?.name ?? null;
  }
  res.json({ ...user, passwordHash: undefined, departmentName });
});

export { router as authRouter, hashPassword, logAction };
