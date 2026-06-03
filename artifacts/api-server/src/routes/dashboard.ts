import { Router } from "express";
import { requireAuth } from "@clerk/express";
import { db, leadsTable, searchesTable, activityTable } from "@workspace/db";
import { eq, sql, desc, gte } from "drizzle-orm";

const router = Router();

router.get("/stats", requireAuth(), async (req, res) => {
  const userId = req.auth.userId!;

  const [
    totalRow,
    qualifiedRow,
    contactedRow,
    interestedRow,
    closedWonRow,
    closedLostRow,
    avgScoreRow,
    totalSearchesRow,
    thisWeekRow,
    lastWeekRow,
  ] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(leadsTable).where(eq(leadsTable.userId, userId)),
    db.select({ count: sql<number>`count(*)` }).from(leadsTable).where(sql`${leadsTable.userId} = ${userId} AND ${leadsTable.status} = 'qualified'`),
    db.select({ count: sql<number>`count(*)` }).from(leadsTable).where(sql`${leadsTable.userId} = ${userId} AND ${leadsTable.status} = 'contacted'`),
    db.select({ count: sql<number>`count(*)` }).from(leadsTable).where(sql`${leadsTable.userId} = ${userId} AND ${leadsTable.status} = 'interested'`),
    db.select({ count: sql<number>`count(*)` }).from(leadsTable).where(sql`${leadsTable.userId} = ${userId} AND ${leadsTable.status} = 'closed_won'`),
    db.select({ count: sql<number>`count(*)` }).from(leadsTable).where(sql`${leadsTable.userId} = ${userId} AND ${leadsTable.status} = 'closed_lost'`),
    db.select({ avg: sql<number>`avg(lead_score)` }).from(leadsTable).where(eq(leadsTable.userId, userId)),
    db.select({ count: sql<number>`count(*)` }).from(searchesTable).where(eq(searchesTable.userId, userId)),
    db.select({ count: sql<number>`count(*)` }).from(leadsTable).where(sql`${leadsTable.userId} = ${userId} AND ${leadsTable.createdAt} >= now() - interval '7 days'`),
    db.select({ count: sql<number>`count(*)` }).from(leadsTable).where(sql`${leadsTable.userId} = ${userId} AND ${leadsTable.createdAt} >= now() - interval '14 days' AND ${leadsTable.createdAt} < now() - interval '7 days'`),
  ]);

  res.json({
    totalLeads: Number(totalRow[0]?.count ?? 0),
    qualifiedLeads: Number(qualifiedRow[0]?.count ?? 0),
    contactedLeads: Number(contactedRow[0]?.count ?? 0),
    interestedLeads: Number(interestedRow[0]?.count ?? 0),
    closedWon: Number(closedWonRow[0]?.count ?? 0),
    closedLost: Number(closedLostRow[0]?.count ?? 0),
    avgLeadScore: +(Number(avgScoreRow[0]?.avg ?? 0)).toFixed(1),
    totalSearches: Number(totalSearchesRow[0]?.count ?? 0),
    leadsThisWeek: Number(thisWeekRow[0]?.count ?? 0),
    leadsLastWeek: Number(lastWeekRow[0]?.count ?? 0),
  });
});

router.get("/pipeline", requireAuth(), async (req, res) => {
  const userId = req.auth.userId!;

  const rows = await db.select({
    status: leadsTable.status,
    count: sql<number>`count(*)`,
  }).from(leadsTable).where(eq(leadsTable.userId, userId)).groupBy(leadsTable.status);

  const total = rows.reduce((sum, r) => sum + Number(r.count), 0);

  const pipeline = rows.map((r) => ({
    status: r.status ?? "new",
    count: Number(r.count),
    percentage: total > 0 ? +((Number(r.count) / total) * 100).toFixed(1) : 0,
  }));

  res.json(pipeline);
});

router.get("/top-leads", requireAuth(), async (req, res) => {
  const userId = req.auth.userId!;
  const limit = Number(req.query.limit) || 5;

  const leads = await db.select().from(leadsTable)
    .where(eq(leadsTable.userId, userId))
    .orderBy(desc(leadsTable.leadScore))
    .limit(limit);

  res.json(leads);
});

router.get("/activity", requireAuth(), async (req, res) => {
  const userId = req.auth.userId!;
  const limit = Number(req.query.limit) || 10;

  const items = await db.select().from(activityTable)
    .where(eq(activityTable.userId, userId))
    .orderBy(desc(activityTable.createdAt))
    .limit(limit);

  res.json(items);
});

router.get("/daily-stats", requireAuth(), async (req, res) => {
  const userId = req.auth.userId!;

  const rows = await db.execute(sql`
    SELECT
      TO_CHAR(gs.d::date, 'YYYY-MM-DD') AS date,
      COALESCE(f.leads_found, 0)::integer AS "leadsFound",
      COALESCE(q.leads_qualified, 0)::integer AS "leadsQualified"
    FROM generate_series(
      NOW() - INTERVAL '13 days', NOW(), INTERVAL '1 day'
    ) AS gs(d)
    LEFT JOIN (
      SELECT DATE(created_at) AS day, COUNT(*)::integer AS leads_found
      FROM leads
      WHERE user_id = ${userId}
      GROUP BY day
    ) f ON f.day = gs.d::date
    LEFT JOIN (
      SELECT DATE(created_at) AS day, COUNT(*)::integer AS leads_qualified
      FROM leads
      WHERE user_id = ${userId} AND status = 'qualified'
      GROUP BY day
    ) q ON q.day = gs.d::date
    ORDER BY gs.d ASC
  `);

  res.json(rows.rows);
});

export default router;
