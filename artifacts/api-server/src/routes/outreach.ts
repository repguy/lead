import { Router } from "express";
import { requireAuth } from "@clerk/express";
import { db, outreachHistoryTable, leadsTable, activityTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { GenerateOutreachBody, ListOutreachHistoryQueryParams } from "@workspace/api-zod";

const router = Router();

function generateOutreachDrafts(
  businessName: string,
  category: string,
  websiteStatus: string | null | undefined,
  hasSocial: boolean,
  tone: string,
): { shortMessage: string; emailDraft: string; followUpDraft: string } {
  const noWebsite = !websiteStatus || websiteStatus === "none";
  const weakWebsite = websiteStatus === "weak";

  const websiteLine = noWebsite
    ? "I noticed your business doesn't appear to have a website yet"
    : weakWebsite
    ? "I noticed your current website could use some improvements"
    : "I came across your business online";

  const greeting = tone === "casual" ? "Hey" : tone === "friendly" ? "Hi there" : "Hello";
  const closing = tone === "casual" ? "Cheers" : tone === "friendly" ? "Best wishes" : "Best regards";

  const shortMessage =
    tone === "casual"
      ? `Hey ${businessName}! 👋 ${noWebsite ? "You don't have a website yet" : "I saw your online presence"}—I build websites for ${category.toLowerCase()} and I'd love to help grow your business online. Worth a quick chat?`
      : tone === "friendly"
      ? `Hi! I work with local ${category.toLowerCase()} to get them more customers online. ${noWebsite ? `${businessName} doesn't have a website yet` : `I noticed ${businessName}'s online presence`} — I'd love to help. Free to connect?`
      : `I specialize in web solutions for local ${category.toLowerCase()}. ${websiteLine} for ${businessName}. I'd welcome the opportunity to discuss how a strong digital presence could grow your business.`;

  const emailDraft = `Subject: ${noWebsite ? "Get ${businessName} Online" : `Improve ${businessName}'s Website`} — Quick Opportunity

${greeting},

My name is [Your Name], and I help ${category.toLowerCase()} like ${businessName} attract more customers through professional web presence.

${websiteLine} for ${businessName}. ${hasSocial ? "I can see you have an active social presence, which is great — a professional website would help convert that engagement into paying customers." : "A professional website paired with your local reputation could significantly increase your customer acquisition."}

Here's what I can offer:
• A modern, mobile-friendly website tailored to your business
• SEO optimization to help customers find you on Google
• Simple content management so you can update it yourself
• Ongoing support whenever you need it

I'd love to schedule a free 15-minute call to show you some examples and discuss what would work best for ${businessName}.

Are you available this week for a quick chat?

${closing},
[Your Name]
[Your Contact Info]`;

  const followUpDraft = `Subject: Following up — ${businessName} Website Opportunity

${greeting},

I wanted to follow up on my previous message about helping ${businessName} strengthen its online presence.

I understand you're busy running your business, so I'll keep this brief. Many ${category.toLowerCase()} in [City] have seen ${noWebsite ? "30-50% more inquiries after launching their first website" : "significant improvements after refreshing their online presence"}.

I'm happy to put together a quick mock-up for ${businessName} at no charge — just to show you what's possible. No commitment required.

Would a 10-minute call this week work for you?

${closing},
[Your Name]`;

  return { shortMessage, emailDraft, followUpDraft };
}

router.post("/", requireAuth(), async (req, res) => {
  const userId = req.auth.userId!;
  const body = GenerateOutreachBody.parse(req.body);
  const tone = body.tone ?? "professional";

  const [lead] = await db.select().from(leadsTable).where(
    and(eq(leadsTable.id, body.leadId), eq(leadsTable.userId, userId))
  );
  if (!lead) return res.status(404).json({ error: "Lead not found" });

  const hasSocial = !!(lead.instagramUrl || lead.facebookUrl || lead.linkedinUrl || lead.tiktokUrl);
  const drafts = generateOutreachDrafts(lead.businessName, lead.category, lead.websiteStatus, hasSocial, tone);

  await db.insert(outreachHistoryTable).values({
    leadId: lead.id,
    leadName: lead.businessName,
    shortMessage: drafts.shortMessage,
    emailDraft: drafts.emailDraft,
    followUpDraft: drafts.followUpDraft,
    tone,
    userId,
  });

  await db.update(leadsTable).set({ outreachCount: (lead.outreachCount ?? 0) + 1 }).where(eq(leadsTable.id, lead.id));

  await db.insert(activityTable).values({
    type: "outreach_generated",
    message: `Outreach drafted for ${lead.businessName}`,
    leadId: lead.id,
    leadName: lead.businessName,
    userId,
  });

  res.json({ leadId: body.leadId, ...drafts, generatedAt: new Date().toISOString() });
});

router.get("/history", requireAuth(), async (req, res) => {
  const userId = req.auth.userId!;
  const params = ListOutreachHistoryQueryParams.parse(req.query);

  let rows;
  if (params.leadId) {
    rows = await db.select().from(outreachHistoryTable)
      .where(and(eq(outreachHistoryTable.userId, userId), eq(outreachHistoryTable.leadId, params.leadId)))
      .orderBy(desc(outreachHistoryTable.createdAt))
      .limit(50);
  } else {
    rows = await db.select().from(outreachHistoryTable)
      .where(eq(outreachHistoryTable.userId, userId))
      .orderBy(desc(outreachHistoryTable.createdAt))
      .limit(50);
  }

  res.json(rows);
});

export default router;
