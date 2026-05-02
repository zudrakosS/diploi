import { Router } from "express";
import { db, reportsTable, commentsTable, usersTable } from "@workspace/db";
import { eq, ilike, sql, and } from "drizzle-orm";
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

router.get("/reports", async (req, res) => {
  const currentUserId = requireAuth(req, res);
  if (!currentUserId) return;

  const { author_id, search } = req.query as Record<string, string>;

  let baseQuery = db
    .select({
      id: reportsTable.id,
      title: reportsTable.title,
      content: reportsTable.content,
      authorId: reportsTable.authorId,
      authorName: usersTable.fullName,
      createdAt: reportsTable.createdAt,
      commentCount: sql<number>`count(${commentsTable.id})::int`,
    })
    .from(reportsTable)
    .leftJoin(usersTable, eq(reportsTable.authorId, usersTable.id))
    .leftJoin(commentsTable, eq(commentsTable.reportId, reportsTable.id))
    .groupBy(reportsTable.id, usersTable.fullName);

  const conditions = [];
  if (author_id) conditions.push(eq(reportsTable.authorId, parseInt(author_id)));
  if (search) conditions.push(ilike(reportsTable.title, `%${search}%`));

  const reports = conditions.length > 0
    ? await baseQuery.where(and(...conditions))
    : await baseQuery;

  res.json(reports);
});

router.post("/reports", async (req, res) => {
  const currentUserId = requireAuth(req, res);
  if (!currentUserId) return;

  const { title, content } = req.body;
  if (!title || !content) {
    res.status(400).json({ error: "Заголовок и содержание обязательны" });
    return;
  }
  const [report] = await db.insert(reportsTable).values({
    title,
    content,
    authorId: currentUserId,
  }).returning();
  await logAction(currentUserId, `Создан отчёт: ${title}`, null, req.ip || null);
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, currentUserId)).limit(1);
  res.status(201).json({ ...report, authorName: user?.fullName ?? "", commentCount: 0 });
});

router.get("/reports/:id", async (req, res) => {
  const currentUserId = requireAuth(req, res);
  if (!currentUserId) return;

  const [report] = await db
    .select({
      id: reportsTable.id,
      title: reportsTable.title,
      content: reportsTable.content,
      authorId: reportsTable.authorId,
      authorName: usersTable.fullName,
      createdAt: reportsTable.createdAt,
      commentCount: sql<number>`count(${commentsTable.id})::int`,
    })
    .from(reportsTable)
    .leftJoin(usersTable, eq(reportsTable.authorId, usersTable.id))
    .leftJoin(commentsTable, eq(commentsTable.reportId, reportsTable.id))
    .where(eq(reportsTable.id, parseInt(req.params.id)))
    .groupBy(reportsTable.id, usersTable.fullName)
    .limit(1);

  if (!report) {
    res.status(404).json({ error: "Отчёт не найден" });
    return;
  }
  res.json(report);
});

router.delete("/reports/:id", async (req, res) => {
  const currentUserId = requireAuth(req, res);
  if (!currentUserId) return;

  const reportId = parseInt(req.params.id);
  const [report] = await db.select().from(reportsTable).where(eq(reportsTable.id, reportId)).limit(1);
  if (!report) {
    res.status(404).json({ error: "Отчёт не найден" });
    return;
  }
  await db.delete(reportsTable).where(eq(reportsTable.id, reportId));
  await logAction(currentUserId, `Удалён отчёт: ${report.title}`, null, req.ip || null);
  res.json({ message: "Отчёт удалён" });
});

router.get("/reports/:id/comments", async (req, res) => {
  const currentUserId = requireAuth(req, res);
  if (!currentUserId) return;

  const comments = await db
    .select({
      id: commentsTable.id,
      reportId: commentsTable.reportId,
      authorId: commentsTable.authorId,
      authorName: usersTable.fullName,
      content: commentsTable.content,
      createdAt: commentsTable.createdAt,
    })
    .from(commentsTable)
    .leftJoin(usersTable, eq(commentsTable.authorId, usersTable.id))
    .where(eq(commentsTable.reportId, parseInt(req.params.id)));

  res.json(comments);
});

router.post("/reports/:id/comments", async (req, res) => {
  const currentUserId = requireAuth(req, res);
  if (!currentUserId) return;

  const { content } = req.body;
  if (!content) {
    res.status(400).json({ error: "Содержание комментария обязательно" });
    return;
  }
  const reportId = parseInt(req.params.id);
  const [comment] = await db.insert(commentsTable).values({
    reportId,
    authorId: currentUserId,
    content,
  }).returning();
  await logAction(currentUserId, `Оставлен комментарий к отчёту ID: ${reportId}`, null, req.ip || null);
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, currentUserId)).limit(1);
  res.status(201).json({ ...comment, authorName: user?.fullName ?? "" });
});

router.delete("/comments/:id", async (req, res) => {
  const currentUserId = requireAuth(req, res);
  if (!currentUserId) return;

  await db.delete(commentsTable).where(eq(commentsTable.id, parseInt(req.params.id)));
  await logAction(currentUserId, `Удалён комментарий ID: ${req.params.id}`, null, req.ip || null);
  res.json({ message: "Комментарий удалён" });
});

export { router as reportsRouter };
