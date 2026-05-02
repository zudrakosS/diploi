import { Router } from "express";
import { db, usersTable, departmentsTable, reportsTable, actionLogsTable } from "@workspace/db";
import { eq, sql, desc, gte } from "drizzle-orm";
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

router.get("/dashboard/stats", async (req, res) => {
  const currentUserId = requireAuth(req, res);
  if (!currentUserId) return;

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [userStats] = await db
    .select({
      total: sql<number>`count(*)::int`,
      online: sql<number>`count(*) filter (where ${usersTable.status} = 'online')::int`,
      offline: sql<number>`count(*) filter (where ${usersTable.status} = 'offline')::int`,
      admins: sql<number>`count(*) filter (where ${usersTable.role} = 'admin')::int`,
      managers: sql<number>`count(*) filter (where ${usersTable.role} = 'manager')::int`,
      employees: sql<number>`count(*) filter (where ${usersTable.role} = 'employee')::int`,
    })
    .from(usersTable);

  const [deptStats] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(departmentsTable);

  const [reportStats] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(reportsTable);

  const [recentReports] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(reportsTable)
    .where(gte(reportsTable.createdAt, sevenDaysAgo));

  res.json({
    totalUsers: userStats.total,
    onlineUsers: userStats.online,
    offlineUsers: userStats.offline,
    totalDepartments: deptStats.total,
    totalReports: reportStats.total,
    recentReports: recentReports.count,
    adminCount: userStats.admins,
    managerCount: userStats.managers,
    employeeCount: userStats.employees,
  });
});

router.get("/dashboard/recent-activity", async (req, res) => {
  const currentUserId = requireAuth(req, res);
  if (!currentUserId) return;

  const activity = await db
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
    .limit(15);

  res.json(activity);
});

export { router as dashboardRouter };
