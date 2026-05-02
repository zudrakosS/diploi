import { Router } from "express";
import { db, actionLogsTable, usersTable } from "@workspace/db";
import { eq, sql, desc } from "drizzle-orm";
import { sessions } from "./auth";

const router = Router();

function requireAuth(req: any, res: any): number | null {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token || !sessions.has(token)) {
    res.status(401).json({ error: "Не авторизован" });
    return null;
  }
  return sessions.get(token)!;
}

router.get("/logs", async (req, res) => {
  const currentUserId = requireAuth(req, res);
  if (!currentUserId) return;

  const { user_id, action, limit = "50", offset = "0" } = req.query as Record<string, string>;
  const lim = Math.min(parseInt(limit) || 50, 200);
  const off = parseInt(offset) || 0;

  let baseQuery = db
    .select({
      id: actionLogsTable.id,
      userId: actionLogsTable.userId,
      userFullName: usersTable.fullName,
      action: actionLogsTable.action,
      details: actionLogsTable.details,
      ip: actionLogsTable.ip,
      createdAt: actionLogsTable.createdAt,
    })
    .from(actionLogsTable)
    .leftJoin(usersTable, eq(actionLogsTable.userId, usersTable.id))
    .orderBy(desc(actionLogsTable.createdAt))
    .limit(lim)
    .offset(off);

  const [countResult] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(actionLogsTable);

  const logs = await baseQuery;
  res.json({ logs, total: countResult.count });
});

export { router as logsRouter };
