import { Router } from "express";
import { requireAuth } from "@clerk/express";
import { db, searchesTable, leadsTable, activityTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { CreateSearchBody, GetSearchParams } from "@workspace/api-zod";

const router = Router();

const BUSINESS_CATEGORIES = [
  "Restaurants", "Cafes", "Salons", "Barbers", "Gyms",
  "Auto repair shops", "Clinics", "Real estate agencies", "Tutors", "Local stores",
  "Bakeries", "Florists", "Plumbers", "Electricians", "Dentists",
];

const WEBSITE_STATUSES = ["none", "none", "weak", "none", "moderate", "weak"] as const;
const LEAD_STATUSES = ["new", "new", "new", "qualified"] as const;

function generateFakeLeads(location: string, categories: string[], count: number, userId: string) {
  const firstNames = ["Marco", "Sofia", "Luca", "Elena", "Carlos", "Maria", "James", "Lisa", "Ahmed", "Nadia"];
  const suffixes = ["& Co", "Services", "Hub", "Studio", "Place", "Center", "Pro", "Express"];

  return Array.from({ length: count }, (_, i) => {
    const category = categories[i % categories.length];
    const name = `${firstNames[i % firstNames.length]}'s ${category} ${suffixes[i % suffixes.length]}`;
    const ws = WEBSITE_STATUSES[i % WEBSITE_STATUSES.length];
    const hasSocial = i % 3 !== 0;
    const hasEmail = i % 2 === 0;
    const followerCount = Math.floor(Math.random() * 15000) + 200;
    const rating = +(Math.random() * 2 + 3).toFixed(1);

    let score = 0;
    if (ws === "none") score += 35;
    else if (ws === "weak") score += 25;
    else if (ws === "moderate") score += 10;
    if (hasEmail) score += 20;
    score += 10;
    if (hasSocial) score += 15;
    if (rating >= 3.5) score += 10;
    if (followerCount >= 500 && followerCount <= 20000) score += 10;
    score = Math.min(score, 100);

    return {
      businessName: name,
      category,
      location,
      websiteStatus: ws,
      websiteUrl: ws !== "none" ? `https://www.${name.toLowerCase().replace(/[^a-z0-9]/g, "")}.com` : undefined,
      email: hasEmail ? `contact@${name.toLowerCase().replace(/[^a-z0-9]/g, "")}.com` : undefined,
      phone: `+1-${Math.floor(Math.random() * 900 + 100)}-${Math.floor(Math.random() * 900 + 100)}-${Math.floor(Math.random() * 9000 + 1000)}`,
      instagramUrl: hasSocial ? `https://instagram.com/${name.toLowerCase().replace(/[^a-z0-9]/g, "")}` : undefined,
      facebookUrl: hasSocial && i % 2 === 0 ? `https://facebook.com/${name.toLowerCase().replace(/[^a-z0-9]/g, "")}` : undefined,
      followerCount,
      businessRating: rating,
      leadScore: score,
      status: LEAD_STATUSES[i % LEAD_STATUSES.length],
      userId,
    };
  });
}

router.get("/", requireAuth(), async (req, res) => {
  const userId = req.auth.userId!;
  const searches = await db.select().from(searchesTable)
    .where(eq(searchesTable.userId, userId))
    .orderBy(desc(searchesTable.createdAt))
    .limit(20);
  res.json(searches);
});

router.post("/", requireAuth(), async (req, res) => {
  const userId = req.auth.userId!;
  const body = CreateSearchBody.parse(req.body);

  const [search] = await db.insert(searchesTable).values({
    location: body.location,
    categories: body.categories,
    country: body.country,
    minFollowers: body.minFollowers,
    maxFollowers: body.maxFollowers,
    status: "running",
    userId,
  }).returning();

  const leadsCount = Math.floor(Math.random() * 8) + 5;
  const fakeLeads = generateFakeLeads(body.location, body.categories, leadsCount, userId);

  const createdLeads = await db.insert(leadsTable).values(fakeLeads as any).returning();

  const [completedSearch] = await db.update(searchesTable)
    .set({ status: "completed", leadsFound: createdLeads.length, completedAt: new Date() })
    .where(eq(searchesTable.id, search.id))
    .returning();

  await db.insert(activityTable).values({
    type: "search_completed",
    message: `Search in ${body.location} found ${createdLeads.length} leads`,
    userId,
  });

  res.status(201).json({ search: completedSearch, leadsCreated: createdLeads.length, leads: createdLeads });
});

router.get("/:id", requireAuth(), async (req, res) => {
  const userId = req.auth.userId!;
  const { id } = GetSearchParams.parse({ id: Number(req.params.id) });
  const [search] = await db.select().from(searchesTable).where(eq(searchesTable.id, id));
  if (!search || search.userId !== userId) return res.status(404).json({ error: "Search not found" });
  res.json(search);
});

export default router;
