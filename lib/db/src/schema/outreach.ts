import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const outreachHistoryTable = pgTable("outreach_history", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").notNull(),
  leadName: text("lead_name").notNull(),
  shortMessage: text("short_message").notNull(),
  emailDraft: text("email_draft").notNull(),
  followUpDraft: text("follow_up_draft").notNull(),
  tone: text("tone").notNull().default("professional"),
  userId: text("user_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertOutreachSchema = createInsertSchema(outreachHistoryTable).omit({ id: true, createdAt: true });
export type InsertOutreach = z.infer<typeof insertOutreachSchema>;
export type OutreachHistory = typeof outreachHistoryTable.$inferSelect;
