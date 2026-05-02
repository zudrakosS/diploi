import { Router } from "express";
import { db, departmentsTable, usersTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { sessions, logAction } from "./auth";

const router = Router();

function requireAuth(req: any, res: any): number | null {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token || !sessions.has(token)) {
    res.status(401).json({ error: "Не авторизован" });
    return null;
  }
  return sessions.get(token)!;
}

router.get("/departments", async (req, res) => {
  const currentUserId = requireAuth(req, res);
  if (!currentUserId) return;

  const deps = await db
    .select({
      id: departmentsTable.id,
      name: departmentsTable.name,
      createdAt: departmentsTable.createdAt,
      userCount: sql<number>`count(${usersTable.id})::int`,
    })
    .from(departmentsTable)
    .leftJoin(usersTable, eq(usersTable.departmentId, departmentsTable.id))
    .groupBy(departmentsTable.id);

  res.json(deps);
});

router.post("/departments", async (req, res) => {
  const currentUserId = requireAuth(req, res);
  if (!currentUserId) return;

  const { name } = req.body;
  if (!name) {
    res.status(400).json({ error: "Название отдела обязательно" });
    return;
  }
  try {
    const [dept] = await db.insert(departmentsTable).values({ name }).returning();
    await logAction(currentUserId, `Создан отдел: ${name}`, null, req.ip || null);
    res.status(201).json({ ...dept, userCount: 0 });
  } catch {
    res.status(400).json({ error: "Отдел с таким названием уже существует" });
  }
});

router.delete("/departments/:id", async (req, res) => {
  const currentUserId = requireAuth(req, res);
  if (!currentUserId) return;

  await db.delete(departmentsTable).where(eq(departmentsTable.id, parseInt(req.params.id)));
  await logAction(currentUserId, `Удалён отдел ID: ${req.params.id}`, null, req.ip || null);
  res.json({ message: "Отдел удалён" });
});

export { router as departmentsRouter };
