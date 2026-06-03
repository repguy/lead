import { Router } from "express";
import { requireAuth } from "@clerk/express";
import { db, userSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { UpdateSettingsBody } from "@workspace/api-zod";

const router = Router();

async function getOrCreateSettings(userId: string) {
  const [existing] = await db.select().from(userSettingsTable).where(eq(userSettingsTable.userId, userId));
  if (existing) return existing;

  const [created] = await db.insert(userSettingsTable).values({
    userId,
    minFollowers: 500,
    maxFollowers: 20000,
    defaultCategories: ["Restaurants", "Cafes", "Salons", "Gyms"],
    preferredTone: "professional",
    aiModel: "gpt-4o-mini",
  }).returning();

  return created;
}

router.get("/", requireAuth(), async (req, res) => {
  const userId = req.auth.userId!;
  const settings = await getOrCreateSettings(userId);
  res.json(settings);
});

router.patch("/", requireAuth(), async (req, res) => {
  const userId = req.auth.userId!;
  const body = UpdateSettingsBody.parse(req.body);
  await getOrCreateSettings(userId);

  const [updated] = await db.update(userSettingsTable)
    .set(body)
    .where(eq(userSettingsTable.userId, userId))
    .returning();

  res.json(updated);
});

export default router;
