import { Router } from "express";
import { db, usersTable, departmentsTable } from "@workspace/db";
import { eq, and, ilike, sql } from "drizzle-orm";
import { sessions, hashPassword, logAction } from "./auth";

const router = Router();

function requireAuth(req: any, res: any): number | null {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token || !sessions.has(token)) {
    res.status(401).json({ error: "Не авторизован" });
    return null;
  }
  return sessions.get(token)!;
}

async function getUserWithDept(userId: number) {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  if (!user) return null;
  let departmentName: string | null = null;
  if (user.departmentId) {
    const [dept] = await db.select().from(departmentsTable).where(eq(departmentsTable.id, user.departmentId)).limit(1);
    departmentName = dept?.name ?? null;
  }
  const { passwordHash: _, ...safeUser } = user;
  return { ...safeUser, departmentName };
}

router.get("/users", async (req, res) => {
  const currentUserId = requireAuth(req, res);
  if (!currentUserId) return;

  const { department_id, role, status, search } = req.query as Record<string, string>;

  let query = db
    .select({
      id: usersTable.id,
      email: usersTable.email,
      fullName: usersTable.fullName,
      role: usersTable.role,
      departmentId: usersTable.departmentId,
      departmentName: departmentsTable.name,
      status: usersTable.status,
      lastActionAt: usersTable.lastActionAt,
      lastLogin: usersTable.lastLogin,
      avatarUrl: usersTable.avatarUrl,
      createdAt: usersTable.createdAt,
    })
    .from(usersTable)
    .leftJoin(departmentsTable, eq(usersTable.departmentId, departmentsTable.id));

  const conditions = [];
  if (department_id) conditions.push(eq(usersTable.departmentId, parseInt(department_id)));
  if (role) conditions.push(eq(usersTable.role, role));
  if (status) conditions.push(eq(usersTable.status, status));
  if (search) conditions.push(ilike(usersTable.fullName, `%${search}%`));

  const users = conditions.length > 0
    ? await query.where(and(...conditions))
    : await query;

  res.json(users.map(u => ({ ...u, departmentName: u.departmentName ?? null })));
});

router.post("/users", async (req, res) => {
  const currentUserId = requireAuth(req, res);
  if (!currentUserId) return;

  const { email, password, fullName, role, departmentId } = req.body;
  if (!email || !password || !fullName || !role) {
    res.status(400).json({ error: "Email, пароль, имя и роль обязательны" });
    return;
  }
  try {
    const [user] = await db.insert(usersTable).values({
      email,
      passwordHash: hashPassword(password),
      fullName,
      role,
      departmentId: departmentId || null,
      status: "offline",
    }).returning();
    await logAction(currentUserId, `Создан пользователь: ${fullName}`, null, req.ip || null);
    res.status(201).json(await getUserWithDept(user.id));
  } catch {
    res.status(400).json({ error: "Пользователь с таким email уже существует" });
  }
});

router.get("/users/:id", async (req, res) => {
  const currentUserId = requireAuth(req, res);
  if (!currentUserId) return;

  const user = await getUserWithDept(parseInt(req.params.id));
  if (!user) {
    res.status(404).json({ error: "Пользователь не найден" });
    return;
  }
  res.json(user);
});

router.patch("/users/:id", async (req, res) => {
  const currentUserId = requireAuth(req, res);
  if (!currentUserId) return;

  const { fullName, role, departmentId, status, avatarUrl } = req.body;
  const updateData: Record<string, unknown> = {};
  if (fullName !== undefined) updateData.fullName = fullName;
  if (role !== undefined) updateData.role = role;
  if (departmentId !== undefined) updateData.departmentId = departmentId;
  if (status !== undefined) updateData.status = status;
  if (avatarUrl !== undefined) updateData.avatarUrl = avatarUrl;

  await db.update(usersTable).set(updateData).where(eq(usersTable.id, parseInt(req.params.id)));
  await logAction(currentUserId, `Обновлён пользователь ID: ${req.params.id}`, null, req.ip || null);
  const updated = await getUserWithDept(parseInt(req.params.id));
  res.json(updated);
});

router.delete("/users/:id", async (req, res) => {
  const currentUserId = requireAuth(req, res);
  if (!currentUserId) return;

  await db.delete(usersTable).where(eq(usersTable.id, parseInt(req.params.id)));
  await logAction(currentUserId, `Удалён пользователь ID: ${req.params.id}`, null, req.ip || null);
  res.json({ message: "Пользователь удалён" });
});

export { router as usersRouter };
