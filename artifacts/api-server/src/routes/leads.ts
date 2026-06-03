import { Router } from "express";
import { requireAuth } from "@clerk/express";
import { db, leadsTable, activityTable } from "@workspace/db";
import { eq, and, gte, lte, isNotNull, sql, desc } from "drizzle-orm";
import {
  ListLeadsQueryParams,
  CreateLeadBody,
  UpdateLeadParams,
  UpdateLeadBody,
  DeleteLeadParams,
  GetLeadParams,
  ScoreLeadParams,
  ExportLeadsQueryParams,
} from "@workspace/api-zod";

const router = Router();

function calculateScore(lead: {
  websiteStatus?: string | null;
  email?: string | null;
  phone?: string | null;
  instagramUrl?: string | null;
  facebookUrl?: string | null;
  linkedinUrl?: string | null;
  tiktokUrl?: string | null;
  followerCount?: number | null;
  businessRating?: number | null;
}): number {
  let score = 0;
  if (lead.websiteStatus === "none") score += 35;
  else if (lead.websiteStatus === "weak") score += 25;
  else if (lead.websiteStatus === "moderate") score += 10;
  if (lead.email) score += 20;
  if (lead.phone) score += 10;
  const hasSocial = lead.instagramUrl || lead.facebookUrl || lead.linkedinUrl || lead.tiktokUrl;
  if (hasSocial) score += 15;
  if (lead.businessRating && lead.businessRating >= 3.5) score += 10;
  if (lead.followerCount && lead.followerCount >= 500 && lead.followerCount <= 20000) score += 10;
  return Math.min(score, 100);
}

router.get("/", requireAuth(), async (req, res) => {
  const userId = req.auth.userId!;
  const params = ListLeadsQueryParams.parse(req.query);

  let query = db.select().from(leadsTable).where(eq(leadsTable.userId, userId));

  const conditions = [eq(leadsTable.userId, userId)];
  if (params.status) conditions.push(eq(leadsTable.status, params.status as any));
  if (params.category) conditions.push(eq(leadsTable.category, params.category));
  if (params.minScore !== undefined) conditions.push(gte(leadsTable.leadScore, params.minScore));
  if (params.maxScore !== undefined) conditions.push(lte(leadsTable.leadScore, params.maxScore));
  if (params.hasEmail === true || params.hasEmail === "true" as any) conditions.push(isNotNull(leadsTable.email));
  if (params.minFollowers !== undefined) conditions.push(gte(leadsTable.followerCount, params.minFollowers));
  if (params.maxFollowers !== undefined) conditions.push(lte(leadsTable.followerCount, params.maxFollowers));

  const limit = Number(params.limit) || 50;
  const offset = Number(params.offset) || 0;

  const [leads, totalResult] = await Promise.all([
    db.select().from(leadsTable)
      .where(and(...conditions))
      .orderBy(desc(leadsTable.leadScore), desc(leadsTable.createdAt))
      .limit(limit)
      .offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(leadsTable).where(and(...conditions)),
  ]);

  const total = Number(totalResult[0]?.count ?? 0);
  res.json({ leads, total });
});

router.post("/", requireAuth(), async (req, res) => {
  const userId = req.auth.userId!;
  const body = CreateLeadBody.parse(req.body);
  const score = calculateScore(body);

  const [lead] = await db.insert(leadsTable).values({ ...body, leadScore: score, userId }).returning();

  await db.insert(activityTable).values({
    type: "lead_created",
    message: `New lead added: ${lead.businessName}`,
    leadId: lead.id,
    leadName: lead.businessName,
    userId,
  });

  res.status(201).json(lead);
});

router.get("/export", requireAuth(), async (req, res) => {
  const userId = req.auth.userId!;
  const params = ExportLeadsQueryParams.parse(req.query);

  const conditions = [eq(leadsTable.userId, userId)];
  if (params.status) conditions.push(eq(leadsTable.status, params.status as any));
  if (params.category) conditions.push(eq(leadsTable.category, params.category));

  const leads = await db.select().from(leadsTable).where(and(...conditions)).orderBy(desc(leadsTable.leadScore));

  let data = "";
  if (params.format === "csv") {
    const headers = ["id","businessName","category","location","websiteStatus","websiteUrl","email","phone","leadScore","status","followerCount","createdAt"];
    data = [headers.join(","), ...leads.map(l =>
      headers.map(h => {
        const v = (l as any)[h];
        return v != null ? `"${String(v).replace(/"/g, '""')}"` : "";
      }).join(",")
    )].join("\n");
  } else if (params.format === "json") {
    data = JSON.stringify(leads, null, 2);
  } else {
    data = JSON.stringify(leads, null, 2);
  }

  res.json({ format: params.format, data, count: leads.length });
});

router.get("/:id", requireAuth(), async (req, res) => {
  const userId = req.auth.userId!;
  const { id } = GetLeadParams.parse({ id: Number(req.params.id) });

  const [lead] = await db.select().from(leadsTable).where(and(eq(leadsTable.id, id), eq(leadsTable.userId, userId)));
  if (!lead) return res.status(404).json({ error: "Lead not found" });
  res.json(lead);
});

router.patch("/:id", requireAuth(), async (req, res) => {
  const userId = req.auth.userId!;
  const { id } = UpdateLeadParams.parse({ id: Number(req.params.id) });
  const body = UpdateLeadBody.parse(req.body);

  const existing = await db.select().from(leadsTable).where(and(eq(leadsTable.id, id), eq(leadsTable.userId, userId)));
  if (!existing[0]) return res.status(404).json({ error: "Lead not found" });

  const merged = { ...existing[0], ...body };
  const score = calculateScore(merged);

  const [lead] = await db.update(leadsTable)
    .set({ ...body, leadScore: score })
    .where(and(eq(leadsTable.id, id), eq(leadsTable.userId, userId)))
    .returning();

  if (body.status && body.status !== existing[0].status) {
    await db.insert(activityTable).values({
      type: "status_changed",
      message: `${lead.businessName} moved to ${body.status.replace("_", " ")}`,
      leadId: lead.id,
      leadName: lead.businessName,
      userId,
    });
  } else {
    await db.insert(activityTable).values({
      type: "lead_updated",
      message: `Lead updated: ${lead.businessName}`,
      leadId: lead.id,
      leadName: lead.businessName,
      userId,
    });
  }

  res.json(lead);
});

router.delete("/:id", requireAuth(), async (req, res) => {
  const userId = req.auth.userId!;
  const { id } = DeleteLeadParams.parse({ id: Number(req.params.id) });

  const [deleted] = await db.delete(leadsTable).where(and(eq(leadsTable.id, id), eq(leadsTable.userId, userId))).returning();
  if (!deleted) return res.status(404).json({ error: "Lead not found" });
  res.status(204).send();
});

router.post("/:id/score", requireAuth(), async (req, res) => {
  const userId = req.auth.userId!;
  const { id } = ScoreLeadParams.parse({ id: Number(req.params.id) });

  const [existing] = await db.select().from(leadsTable).where(and(eq(leadsTable.id, id), eq(leadsTable.userId, userId)));
  if (!existing) return res.status(404).json({ error: "Lead not found" });

  const score = calculateScore(existing);
  const [lead] = await db.update(leadsTable).set({ leadScore: score }).where(eq(leadsTable.id, id)).returning();
  res.json(lead);
});

export default router;
