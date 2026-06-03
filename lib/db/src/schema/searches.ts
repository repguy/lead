import { pgTable, text, serial, timestamp, integer, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const searchStatusEnum = pgEnum("search_status", ["pending", "running", "completed", "failed"]);

export const searchesTable = pgTable("searches", {
  id: serial("id").primaryKey(),
  location: text("location").notNull(),
  categories: text("categories").array().notNull(),
  country: text("country"),
  minFollowers: integer("min_followers"),
  maxFollowers: integer("max_followers"),
  status: searchStatusEnum("status").default("pending"),
  leadsFound: integer("leads_found").notNull().default(0),
  userId: text("user_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const insertSearchSchema = createInsertSchema(searchesTable).omit({ id: true, createdAt: true, completedAt: true, leadsFound: true });
export type InsertSearch = z.infer<typeof insertSearchSchema>;
export type Search = typeof searchesTable.$inferSelect;
