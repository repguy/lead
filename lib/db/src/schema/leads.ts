import { pgTable, text, serial, timestamp, integer, real, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const websiteStatusEnum = pgEnum("website_status", ["none", "weak", "moderate", "strong"]);
export const leadStatusEnum = pgEnum("lead_status", ["new", "qualified", "contacted", "follow_up", "interested", "closed_won", "closed_lost"]);

export const leadsTable = pgTable("leads", {
  id: serial("id").primaryKey(),
  businessName: text("business_name").notNull(),
  category: text("category").notNull(),
  location: text("location").notNull(),
  websiteStatus: websiteStatusEnum("website_status").default("none"),
  websiteUrl: text("website_url"),
  email: text("email"),
  phone: text("phone"),
  instagramUrl: text("instagram_url"),
  facebookUrl: text("facebook_url"),
  linkedinUrl: text("linkedin_url"),
  tiktokUrl: text("tiktok_url"),
  followerCount: integer("follower_count"),
  businessRating: real("business_rating"),
  leadScore: integer("lead_score").notNull().default(0),
  notes: text("notes"),
  status: leadStatusEnum("status").default("new"),
  outreachCount: integer("outreach_count").notNull().default(0),
  userId: text("user_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertLeadSchema = createInsertSchema(leadsTable).omit({ id: true, createdAt: true, updatedAt: true, outreachCount: true });
export type InsertLead = z.infer<typeof insertLeadSchema>;
export type Lead = typeof leadsTable.$inferSelect;
