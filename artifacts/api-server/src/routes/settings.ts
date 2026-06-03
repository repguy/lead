import { Router } from "express";
import { db, userSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { UpdateSettingsBody } from "@workspace/api-zod";

const router = Router();
const DEFAULT_USER = "default";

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

router.get("/", async (req, res) => {
  const settings = await getOrCreateSettings(DEFAULT_USER);
  res.json(settings);
});

router.patch("/", async (req, res) => {
  const body = UpdateSettingsBody.parse(req.body);
  await getOrCreateSettings(DEFAULT_USER);

  const [updated] = await db.update(userSettingsTable)
    .set(body)
    .where(eq(userSettingsTable.userId, DEFAULT_USER))
    .returning();

  res.json(updated);
});

export default router;
