"use server";

import { and, eq, gte, inArray, lt, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { checkPassword, createSession, destroySession, loginThrottle, requireAdmin } from "@/lib/auth";
import { isHexColor } from "@/lib/color";
import { slugify } from "@/lib/slug";
import { removeImage, saveImage, UploadError } from "@/lib/storage";
import { dayKey, dayRange, isDayKey, parseLocalDateTime } from "@/lib/time";

const { teams, positions, tickets, ticketItems, articles, comments, settings } = schema;

export type FormState = { error?: string; ok?: string };

const str = (max = 200) => z.string().trim().max(max);
const optStr = (max = 200) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));
const bool = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

function fail(e: unknown): FormState {
  if (e instanceof UploadError) return { error: e.message };
  if (e instanceof z.ZodError) return { error: e.issues.map((i) => i.message).join("; ") };
  const code = (e as { cause?: { code?: string }; code?: string })?.cause?.code ?? (e as { code?: string })?.code;
  if (code === "23505") return { error: "ასეთი ჩანაწერი უკვე არსებობს" };
  if (code === "23503") return { error: "ჩანაწერი გამოიყენება სხვაგან და ვერ წაიშლება" };
  console.error(e);
  return { error: "შეცდომა შენახვისას" };
}

function refresh() {
  revalidatePath("/", "layout");
}

/* ============ ავტორიზაცია ============ */

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const t = loginThrottle(ip);
  if (t.blocked) return { error: "ძალიან ბევრი მცდელობა. სცადე 15 წუთში." };
  const password = String(form.get("password") ?? "");
  if (!checkPassword(password)) {
    t.fail();
    return { error: "პაროლი არასწორია" };
  }
  t.ok();
  await createSession();
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}

/* ============ გუნდები ============ */

const teamSchema = z.object({
  name: str(80).min(1, "სახელი სავალდებულოა"),
  shortName: optStr(12),
  country: optStr(60),
});

export async function saveTeam(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(form.get("id")) || null;
  try {
    const data = teamSchema.parse(Object.fromEntries(form));
    const logo = await saveImage(form.get("logo"), "teams");
    if (id) {
      const prev = await db.query.teams.findFirst({ where: eq(teams.id, id) });
      if (!prev) return { error: "გუნდი ვერ მოიძებნა" };
      const removeLogo = form.get("removeLogo") === "on";
      await db
        .update(teams)
        .set({ ...data, logo: logo ?? (removeLogo ? null : prev.logo) })
        .where(eq(teams.id, id));
      if (logo || removeLogo) await removeImage(prev.logo);
    } else {
      await db.insert(teams).values({ ...data, logo });
    }
  } catch (e) {
    return fail(e);
  }
  refresh();
  if (id) redirect("/admin/teams");
  return { ok: `„${String(form.get("name")).trim()}“ დაემატა` };
}

export async function deleteTeam(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  const used = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(positions)
    .where(sql`${positions.homeTeamId} = ${id} or ${positions.awayTeamId} = ${id}`);
  if (used[0].n > 0) redirect(`/admin/teams?error=used`);
  const [row] = await db.delete(teams).where(eq(teams.id, id)).returning();
  await removeImage(row?.logo);
  refresh();
  redirect("/admin/teams");
}

/* ============ პოზიციები ============ */

async function teamIdByName(name: string): Promise<number | null> {
  const t = await db.query.teams.findFirst({ where: sql`lower(${teams.name}) = lower(${name.trim()})`, columns: { id: true } });
  return t?.id ?? null;
}

const oddsSchema = z
  .number({ message: "კოეფიციენტი რიცხვი უნდა იყოს" })
  .min(1.01, "კოეფიციენტი მინიმუმ 1.01")
  .max(99999, "კოეფიციენტი ძალიან დიდია");

const positionSchema = z.object({
  kickoff: z.string().transform((v, ctx) => {
    const d = parseLocalDateTime(v);
    if (!d) ctx.addIssue({ code: "custom", message: "თარიღი/დრო არასწორია" });
    return d as Date;
  }),
  competition: optStr(80),
  home: str(80).min(1, "მასპინძელი გუნდი სავალდებულოა"),
  away: str(80).min(1, "სტუმარი გუნდი სავალდებულოა"),
  market: optStr(60),
  pick: str(120).min(1, "პროგნოზი სავალდებულოა"),
  odds: z.string().transform((v) => Number(v.replace(",", "."))).pipe(oddsSchema),
  confidence: z
    .string()
    .optional()
    .transform((v) => (v && v.trim() ? Number(v.replace(",", ".")) : null))
    .refine((v) => v == null || (v > 0 && v <= 100), "შეფასება 1–100%"),
  note: optStr(500),
  featured: bool,
  published: bool,
});

export async function savePosition(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(form.get("id")) || null;
  let day: string;
  try {
    const d = positionSchema.parse(Object.fromEntries(form));
    const [homeTeamId, awayTeamId] = await Promise.all([teamIdByName(d.home), teamIdByName(d.away)]);
    if (!homeTeamId) return { error: `გუნდი „${d.home}“ ბაზაში არ არის — ჯერ დაამატე „გუნდებში“` };
    if (!awayTeamId) return { error: `გუნდი „${d.away}“ ბაზაში არ არის — ჯერ დაამატე „გუნდებში“` };
    if (homeTeamId === awayTeamId) return { error: "გუნდები ერთნაირია" };
    const values = {
      kickoff: d.kickoff,
      competition: d.competition,
      homeTeamId,
      awayTeamId,
      market: d.market,
      pick: d.pick,
      odds: d.odds.toFixed(2),
      confidence: d.confidence == null ? null : d.confidence.toFixed(2),
      note: d.note,
      featured: d.featured,
      published: d.published,
    };
    day = dayKey(d.kickoff);
    await db.transaction(async (tx) => {
      let pid = id;
      if (pid) await tx.update(positions).set(values).where(eq(positions.id, pid));
      else [{ id: pid }] = await tx.insert(positions).values(values).returning({ id: positions.id });
      if (d.featured) await unfeatureOtherPositions(tx, day, pid!);
    });
  } catch (e) {
    return fail(e);
  }
  refresh();
  if (id || form.get("next") === "list") redirect(`/admin/positions?d=${day}`);
  return { ok: "პოზიცია დაემატა" };
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function unfeatureOtherPositions(tx: Tx, day: string, keepId: number) {
  const [from, to] = dayRange(day);
  await tx
    .update(positions)
    .set({ featured: false })
    .where(and(gte(positions.kickoff, from), lt(positions.kickoff, to), ne(positions.id, keepId), eq(positions.featured, true)));
}

/**
 * სწრაფი ჩატვირთვა. თითო ხაზი:
 *   21:00 | პრემიერ ლიგა | არსენალი - ჩელსი | ორივე გაიტანს | 1.85 | ბაზარი(არასავალდ.)
 */
export async function bulkPositions(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const day = String(form.get("day"));
  if (!isDayKey(day)) return { error: "აირჩიე დღე" };
  const lines = String(form.get("lines") ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));
  if (!lines.length) return { error: "ჩასვი ერთი ხაზი მაინც" };
  if (lines.length > 100) return { error: "ერთ ჯერზე მაქსიმუმ 100 ხაზი" };

  const errors: string[] = [];
  const rows: (typeof positions.$inferInsert)[] = [];
  for (const [i, line] of lines.entries()) {
    const n = i + 1;
    const parts = line.split("|").map((s) => s.trim());
    if (parts.length < 5) {
      errors.push(`ხაზი ${n}: საჭიროა მინიმუმ 5 ველი, გამყოფი „|“`);
      continue;
    }
    const [time, competition, match, pick, oddsRaw, market] = parts;
    const kickoff = /^\d{1,2}:\d{2}$/.test(time) ? parseLocalDateTime(`${day}T${time.padStart(5, "0")}`) : null;
    if (!kickoff) errors.push(`ხაზი ${n}: დრო „${time}“ არასწორია (HH:MM)`);
    const teamsPair = match.split(/\s+[-–—]\s+/);
    if (teamsPair.length !== 2) {
      errors.push(`ხაზი ${n}: გუნდები გამოყავი „ - “-ით`);
      continue;
    }
    const [homeId, awayId] = await Promise.all(teamsPair.map(teamIdByName));
    if (!homeId) errors.push(`ხაზი ${n}: გუნდი „${teamsPair[0]}“ ბაზაში არ არის`);
    if (!awayId) errors.push(`ხაზი ${n}: გუნდი „${teamsPair[1]}“ ბაზაში არ არის`);
    const odds = oddsSchema.safeParse(Number(oddsRaw.replace(",", ".")));
    if (!odds.success) errors.push(`ხაზი ${n}: კოეფიციენტი „${oddsRaw}“ არასწორია`);
    if (!pick) errors.push(`ხაზი ${n}: პროგნოზი ცარიელია`);
    if (kickoff && homeId && awayId && odds.success && pick)
      rows.push({
        kickoff,
        competition: competition || null,
        homeTeamId: homeId,
        awayTeamId: awayId,
        pick: pick.slice(0, 120),
        market: market?.slice(0, 60) || null,
        odds: odds.data.toFixed(2),
      });
  }
  if (errors.length) return { error: errors.slice(0, 12).join("\n") + (errors.length > 12 ? `\n…და კიდევ ${errors.length - 12}` : "") };
  await db.insert(positions).values(rows);
  refresh();
  redirect(`/admin/positions?d=${day}&added=${rows.length}`);
}

const settleSchema = z.object({
  id: z.coerce.number().int().positive(),
  status: z.enum(["PENDING", "WON", "LOST", "VOID"]),
  score: optStr(12),
});

/** შედეგის დაფიქსირება ცხრილიდან */
export async function settlePosition(form: FormData) {
  await requireAdmin();
  const d = settleSchema.parse(Object.fromEntries(form));
  await db.update(positions).set({ status: d.status, score: d.score }).where(eq(positions.id, d.id));
  refresh();
}

export async function toggleFeaturedPosition(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  const p = await db.query.positions.findFirst({ where: eq(positions.id, id) });
  if (!p) return;
  await db.transaction(async (tx) => {
    await tx.update(positions).set({ featured: !p.featured }).where(eq(positions.id, id));
    if (!p.featured) await unfeatureOtherPositions(tx, dayKey(p.kickoff), id);
  });
  refresh();
}

export async function deletePosition(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  const [row] = await db.delete(positions).where(eq(positions.id, id)).returning({ kickoff: positions.kickoff });
  refresh();
  redirect(`/admin/positions${row ? `?d=${dayKey(row.kickoff)}` : ""}`);
}

/* ============ ბილეთები ============ */

const ticketSchema = z.object({
  day: z.string().refine(isDayKey, "დღე არასწორია"),
  title: optStr(120),
  note: optStr(600),
  featured: bool,
  published: bool,
});

export async function saveTicket(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(form.get("id")) || null;
  let day: string;
  try {
    const d = ticketSchema.parse(Object.fromEntries(form));
    day = d.day;
    const ids = form
      .getAll("positionIds")
      .map(Number)
      .filter((n) => Number.isInteger(n) && n > 0);
    const unique = [...new Set(ids)];
    if (unique.length < 2) return { error: "ბილეთში აირჩიე მინიმუმ 2 პოზიცია" };
    if (unique.length > 30) return { error: "მაქსიმუმ 30 პოზიცია" };
    const found = await db.select({ id: positions.id }).from(positions).where(inArray(positions.id, unique));
    if (found.length !== unique.length) return { error: "ზოგიერთი პოზიცია ვერ მოიძებნა" };

    await db.transaction(async (tx) => {
      let tid = id;
      const values = { day: d.day, title: d.title, note: d.note, featured: d.featured, published: d.published };
      if (tid) await tx.update(tickets).set(values).where(eq(tickets.id, tid));
      else [{ id: tid }] = await tx.insert(tickets).values(values).returning({ id: tickets.id });
      await tx.delete(ticketItems).where(eq(ticketItems.ticketId, tid!));
      await tx.insert(ticketItems).values(unique.map((positionId, order) => ({ ticketId: tid!, positionId, order })));
      if (d.featured)
        await tx
          .update(tickets)
          .set({ featured: false })
          .where(and(eq(tickets.day, d.day), ne(tickets.id, tid!), eq(tickets.featured, true)));
    });
  } catch (e) {
    return fail(e);
  }
  refresh();
  redirect(`/admin/tickets?d=${day}`);
}

export async function toggleFeaturedTicket(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  const t = await db.query.tickets.findFirst({ where: eq(tickets.id, id) });
  if (!t) return;
  await db.transaction(async (tx) => {
    await tx.update(tickets).set({ featured: !t.featured }).where(eq(tickets.id, id));
    if (!t.featured)
      await tx
        .update(tickets)
        .set({ featured: false })
        .where(and(eq(tickets.day, t.day), ne(tickets.id, id)));
  });
  refresh();
}

export async function deleteTicket(form: FormData) {
  await requireAdmin();
  await db.delete(tickets).where(eq(tickets.id, Number(form.get("id"))));
  refresh();
  redirect("/admin/tickets");
}

/* ============ განხილვები ============ */

const articleSchema = z.object({
  title: str(160).min(3, "სათაური სავალდებულოა"),
  slug: optStr(90),
  excerpt: optStr(300),
  body: z.string().trim().min(20, "განხილვის ტექსტი ძალიან მოკლეა").max(50_000),
  positionId: z
    .string()
    .optional()
    .transform((v) => (v ? Number(v) : null)),
  published: bool,
});

async function uniqueSlug(base: string, exceptId: number | null): Promise<string> {
  let slug = base;
  for (let i = 2; ; i++) {
    const hit = await db.query.articles.findFirst({ where: eq(articles.slug, slug), columns: { id: true } });
    if (!hit || hit.id === exceptId) return slug;
    slug = `${base}-${i}`;
  }
}

export async function saveArticle(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(form.get("id")) || null;
  try {
    const d = articleSchema.parse(Object.fromEntries(form));
    const slug = await uniqueSlug(slugify(d.slug || d.title), id);
    const cover = await saveImage(form.get("cover"), "articles");
    const values = { title: d.title, slug, excerpt: d.excerpt, body: d.body, positionId: d.positionId, published: d.published };
    if (id) {
      const prev = await db.query.articles.findFirst({ where: eq(articles.id, id) });
      if (!prev) return { error: "განხილვა ვერ მოიძებნა" };
      await db
        .update(articles)
        .set({ ...values, cover: cover ?? prev.cover })
        .where(eq(articles.id, id));
      if (cover) await removeImage(prev.cover);
    } else {
      await db.insert(articles).values({ ...values, cover });
    }
  } catch (e) {
    return fail(e);
  }
  refresh();
  redirect("/admin/articles");
}

export async function deleteArticle(form: FormData) {
  await requireAdmin();
  const [row] = await db.delete(articles).where(eq(articles.id, Number(form.get("id")))).returning();
  await removeImage(row?.cover);
  refresh();
  redirect("/admin/articles");
}

/* ============ კომენტარები ============ */

export async function toggleCommentHidden(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  await db.update(comments).set({ hidden: sql`not ${comments.hidden}` }).where(eq(comments.id, id));
  refresh();
}

export async function deleteComment(form: FormData) {
  await requireAdmin();
  await db.delete(comments).where(eq(comments.id, Number(form.get("id"))));
  refresh();
}

/* ============ პარამეტრები / სპონსორი ============ */

const settingsSchema = z.object({
  siteName: str(60).min(1),
  accent: z.string().refine(isHexColor, "ფერი უნდა იყოს #RRGGBB"),
  sponsorActive: bool,
  sponsorName: optStr(80),
  sponsorUrl: optStr(300).refine((v) => !v || /^https?:\/\//.test(v), "ბმული უნდა იწყებოდეს https://-ით"),
  sponsorAccent: z
    .string()
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v == null || isHexColor(v), "სპონსორის ფერი უნდა იყოს #RRGGBB"),
});

export async function saveSettings(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  try {
    const d = settingsSchema.parse(Object.fromEntries(form));
    if (d.sponsorActive && !d.sponsorName) return { error: "სპონსორის ჩასართავად მიუთითე სახელი" };
    const prev = await db.query.settings.findFirst();
    const logo = await saveImage(form.get("sponsorLogo"), "sponsor");
    const removeLogo = form.get("removeSponsorLogo") === "on";
    const values = { ...d, sponsorLogo: logo ?? (removeLogo ? null : (prev?.sponsorLogo ?? null)) };
    await db
      .insert(settings)
      .values({ id: 1, ...values })
      .onConflictDoUpdate({ target: settings.id, set: values });
    if ((logo || removeLogo) && prev?.sponsorLogo) await removeImage(prev.sponsorLogo);
  } catch (e) {
    return fail(e);
  }
  refresh();
  return { ok: "შენახულია" };
}
