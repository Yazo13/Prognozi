"use server";

import { and, eq, gte } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { ensureVisitorId } from "@/lib/visitor";

const { reactions, comments, articles } = schema;

/** ლაიქი/დისლაიქი. იგივე ღილაკზე მეორედ დაჭერა აუქმებს რეაქციას. */
export async function react(target: "position" | "ticket", id: number, value: -1 | 1): Promise<void> {
  if ((target !== "position" && target !== "ticket") || !Number.isInteger(id) || id <= 0 || (value !== 1 && value !== -1)) return;
  const visitorId = await ensureVisitorId();
  const col = target === "position" ? reactions.positionId : reactions.ticketId;
  await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(reactions)
      .where(and(eq(reactions.visitorId, visitorId), eq(col, id)))
      .for("update");
    if (existing?.value === value) {
      await tx.delete(reactions).where(eq(reactions.id, existing.id));
    } else if (existing) {
      await tx.update(reactions).set({ value }).where(eq(reactions.id, existing.id));
    } else {
      await tx
        .insert(reactions)
        .values({ visitorId, value, positionId: target === "position" ? id : null, ticketId: target === "ticket" ? id : null })
        .onConflictDoNothing();
    }
  }).catch(() => {
    /* არარსებული id (FK) — უგულებელვყოფთ */
  });
  revalidatePath("/", "layout");
}

const commentSchema = z.object({
  articleId: z.coerce.number().int().positive(),
  author: z.string().trim().min(2, "სახელი ძალიან მოკლეა").max(40),
  body: z.string().trim().min(2, "კომენტარი ცარიელია").max(1000, "მაქსიმუმ 1000 სიმბოლო"),
  website: z.string().max(0).optional(), // honeypot
});

export type CommentState = { ok: boolean; error?: string };

export async function addComment(_: CommentState, form: FormData): Promise<CommentState> {
  const parsed = commentSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "შეცდომა" };
  const { articleId, author, body } = parsed.data;
  const visitorId = await ensureVisitorId();

  // 1 კომენტარი 30 წამში ერთ სტუმარზე
  const recent = await db
    .select({ id: comments.id })
    .from(comments)
    .where(and(eq(comments.visitorId, visitorId), gte(comments.createdAt, new Date(Date.now() - 30_000))))
    .limit(1);
  if (recent.length) return { ok: false, error: "მოიცადე რამდენიმე წამი და სცადე თავიდან" };

  const article = await db.query.articles.findFirst({
    where: and(eq(articles.id, articleId), eq(articles.published, true)),
    columns: { slug: true },
  });
  if (!article) return { ok: false, error: "განხილვა ვერ მოიძებნა" };

  await db.insert(comments).values({ articleId, author, body, visitorId });
  revalidatePath(`/ganxilvebi/${article.slug}`);
  return { ok: true };
}
