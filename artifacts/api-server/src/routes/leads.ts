import { Router } from "express";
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
const DEFAULT_USER = "default";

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

router.get("/", async (req, res) => {
  const userId = DEFAULT_USER;
  const params = ListLeadsQueryParams.parse(req.query);

  const conditions = [eq(leadsTable.userId, userId)];
  if (params.status) conditions.push(eq(leadsTable.status, params.status as any));
  if (params.category) conditions.push(eq(leadsTable.category, params.category));
  if (params.minScore) conditions.push(gte(leadsTable.leadScore, params.minScore));
  if (params.maxScore) conditions.push(lte(leadsTable.leadScore, params.maxScore));
  if (params.hasWebsite === false) conditions.push(eq(leadsTable.websiteStatus, "none"));
  if (params.hasEmail === true) conditions.push(isNotNull(leadsTable.email));

  const leads = await db.select().from(leadsTable)
    .where(and(...conditions))
    .orderBy(desc(leadsTable.leadScore))
    .limit(params.limit ?? 50)
    .offset(params.offset ?? 0);

  res.json(leads);
});

router.post("/", async (req, res) => {
  const userId = DEFAULT_USER;
  const body = CreateLeadBody.parse(req.body);
  const score = calculateScore(body as any);

  const [lead] = await db.insert(leadsTable).values({
    ...body,
    leadScore: score,
    userId,
  } as any).returning();

  await db.insert(activityTable).values({
    type: "lead_added",
    message: `Lead added: ${lead.businessName}`,
    leadId: lead.id,
    leadName: lead.businessName,
    userId,
  });

  res.status(201).json(lead);
});

router.get("/:id", async (req, res) => {
  const userId = DEFAULT_USER;
  const { id } = GetLeadParams.parse({ id: Number(req.params.id) });
  const [lead] = await db.select().from(leadsTable).where(and(eq(leadsTable.id, id), eq(leadsTable.userId, userId)));
  if (!lead) return res.status(404).json({ error: "Lead not found" });
  res.json(lead);
});

router.patch("/:id", async (req, res) => {
  const userId = DEFAULT_USER;
  const { id } = UpdateLeadParams.parse({ id: Number(req.params.id) });
  const body = UpdateLeadBody.parse(req.body);

  const [existing] = await db.select().from(leadsTable).where(and(eq(leadsTable.id, id), eq(leadsTable.userId, userId)));
  if (!existing) return res.status(404).json({ error: "Lead not found" });

  const merged = { ...existing, ...body };
  const newScore = calculateScore(merged as any);

  const [updated] = await db.update(leadsTable)
    .set({ ...body, leadScore: newScore, updatedAt: new Date() } as any)
    .where(eq(leadsTable.id, id))
    .returning();

  if (body.status && body.status !== existing.status) {
    await db.insert(activityTable).values({
      type: "status_changed",
      message: `${existing.businessName} moved to ${body.status}`,
      leadId: id,
      leadName: existing.businessName,
      userId,
    });
  }

  res.json(updated);
});

router.delete("/:id", async (req, res) => {
  const userId = DEFAULT_USER;
  const { id } = DeleteLeadParams.parse({ id: Number(req.params.id) });
  const [existing] = await db.select().from(leadsTable).where(and(eq(leadsTable.id, id), eq(leadsTable.userId, userId)));
  if (!existing) return res.status(404).json({ error: "Lead not found" });

  await db.delete(leadsTable).where(eq(leadsTable.id, id));
  res.status(204).send();
});

router.post("/:id/score", async (req, res) => {
  const userId = DEFAULT_USER;
  const { id } = ScoreLeadParams.parse({ id: Number(req.params.id) });
  const [lead] = await db.select().from(leadsTable).where(and(eq(leadsTable.id, id), eq(leadsTable.userId, userId)));
  if (!lead) return res.status(404).json({ error: "Lead not found" });

  const score = calculateScore(lead as any);
  const [updated] = await db.update(leadsTable).set({ leadScore: score, updatedAt: new Date() }).where(eq(leadsTable.id, id)).returning();
  res.json({ leadScore: updated.leadScore });
});

router.get("/export", async (req, res) => {
  const userId = DEFAULT_USER;
  const params = ExportLeadsQueryParams.parse(req.query);

  const leads = await db.select().from(leadsTable)
    .where(eq(leadsTable.userId, userId))
    .orderBy(desc(leadsTable.leadScore));

  if (params.format === "csv") {
    const headers = ["id","businessName","category","location","websiteStatus","websiteUrl","email","phone","leadScore","status","notes"];
    const rows = leads.map(l => headers.map(h => JSON.stringify((l as any)[h] ?? "")).join(","));
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=leads.csv");
    res.send([headers.join(","), ...rows].join("\n"));
  } else {
    res.json(leads);
  }
});

export default router;
