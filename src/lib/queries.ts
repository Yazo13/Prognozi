import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { and, asc, count, desc, eq, gte, inArray, lt, ne, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { PickStatus } from "@/db/schema";
import { dayRange } from "./time";
import { positionProbability, ticketOdds, ticketProbability, ticketStatus } from "./odds";
import { readVisitorId } from "./visitor";

const { positions, tickets, ticketItems, reactions, articles, comments } = schema;

export type TeamLite = { id: number; name: string; shortName: string | null; logo: string | null };
export type Vote = -1 | 0 | 1;
export type Reactions = { likes: number; dislikes: number; mine: Vote };

export type PositionView = {
  id: number;
  kickoff: Date;
  competition: string | null;
  market: string | null;
  pick: string;
  odds: number;
  confidence: number | null;
  probability: number;
  status: PickStatus;
  score: string | null;
  note: string | null;
  featured: boolean;
  home: TeamLite;
  away: TeamLite;
  articleSlug: string | null;
  reactions: Reactions;
};

export type TicketView = {
  id: number;
  title: string | null;
  day: string;
  note: string | null;
  featured: boolean;
  legs: PositionView[];
  totalOdds: number;
  probability: number;
  status: PickStatus;
  reactions: Reactions;
};

const teamCols = { columns: { id: true, name: true, shortName: true, logo: true } } as const;
const positionWith = {
  homeTeam: teamCols,
  awayTeam: teamCols,
  articles: {
    columns: { slug: true },
    where: eq(articles.published, true),
    limit: 1,
  },
} as const;

type PositionRow = Awaited<ReturnType<typeof loadPositions>>[number];

function loadPositions(where: Parameters<typeof db.query.positions.findMany>[0]) {
  return db.query.positions.findMany({ ...where, with: positionWith });
}

/* ---------- რეაქციები ---------- */

async function reactionMap(target: "position" | "ticket", ids: number[]): Promise<Map<number, Reactions>> {
  const map = new Map<number, Reactions>();
  if (ids.length === 0) return map;
  const col = target === "position" ? reactions.positionId : reactions.ticketId;
  const [rows, visitor] = await Promise.all([
    db
      .select({
        id: col,
        likes: sql<number>`count(*) filter (where ${reactions.value} = 1)::int`,
        dislikes: sql<number>`count(*) filter (where ${reactions.value} = -1)::int`,
      })
      .from(reactions)
      .where(inArray(col, ids))
      .groupBy(col),
    readVisitorId(),
  ]);
  for (const id of ids) map.set(id, { likes: 0, dislikes: 0, mine: 0 });
  for (const r of rows) if (r.id != null) map.set(r.id, { likes: r.likes, dislikes: r.dislikes, mine: 0 });
  if (visitor) {
    const mine = await db
      .select({ id: col, value: reactions.value })
      .from(reactions)
      .where(and(eq(reactions.visitorId, visitor), inArray(col, ids)));
    for (const m of mine) if (m.id != null) map.get(m.id)!.mine = m.value as Vote;
  }
  return map;
}

function toView(p: PositionRow, rx: Map<number, Reactions>): PositionView {
  const odds = Number(p.odds);
  const confidence = p.confidence == null ? null : Number(p.confidence);
  return {
    id: p.id,
    kickoff: p.kickoff,
    competition: p.competition,
    market: p.market,
    pick: p.pick,
    odds,
    confidence,
    probability: positionProbability({ odds, confidence }),
    status: p.status,
    score: p.score,
    note: p.note,
    featured: p.featured,
    home: p.homeTeam,
    away: p.awayTeam,
    articleSlug: p.articles[0]?.slug ?? null,
    reactions: rx.get(p.id) ?? { likes: 0, dislikes: 0, mine: 0 },
  };
}

async function hydratePositions(rows: PositionRow[]): Promise<PositionView[]> {
  const rx = await reactionMap("position", rows.map((r) => r.id));
  return rows.map((r) => toView(r, rx));
}

/* ---------- პოზიციები ---------- */

export const getPositionsByDay = cache(async (day: string): Promise<PositionView[]> => {
  await connection();
  const [from, to] = dayRange(day);
  const rows = await loadPositions({
    where: and(eq(positions.published, true), gte(positions.kickoff, from), lt(positions.kickoff, to)),
    orderBy: [asc(positions.kickoff), asc(positions.id)],
  });
  return hydratePositions(rows);
});

export async function getPosition(id: number): Promise<PositionView | null> {
  await connection();
  const rows = await loadPositions({ where: and(eq(positions.id, id), eq(positions.published, true)) });
  if (!rows[0]) return null;
  return (await hydratePositions(rows))[0];
}

/** ბოლო შედეგები (დასრულებული პოზიციები) */
export async function getRecentResults(limit = 8): Promise<PositionView[]> {
  await connection();
  const rows = await loadPositions({
    where: and(eq(positions.published, true), ne(positions.status, "PENDING")),
    orderBy: [desc(positions.kickoff)],
    limit,
  });
  return hydratePositions(rows);
}

/* ---------- ბილეთები ---------- */

async function hydrateTickets(rows: (typeof tickets.$inferSelect)[]): Promise<TicketView[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((t) => t.id);
  const items = await db.query.ticketItems.findMany({
    where: inArray(ticketItems.ticketId, ids),
    orderBy: [asc(ticketItems.order)],
    with: { position: { with: positionWith } },
  });
  const legs = await hydratePositions(items.map((i) => i.position));
  const legById = new Map(legs.map((l) => [l.id, l]));
  const rx = await reactionMap("ticket", ids);
  return rows.map((t) => {
    const tl = items.filter((i) => i.ticketId === t.id).map((i) => legById.get(i.positionId)!);
    return {
      id: t.id,
      title: t.title,
      day: t.day,
      note: t.note,
      featured: t.featured,
      legs: tl,
      totalOdds: ticketOdds(tl),
      probability: ticketProbability(tl),
      status: ticketStatus(tl),
      reactions: rx.get(t.id)!,
    };
  });
}

export const getTicketsByDay = cache(async (day: string): Promise<TicketView[]> => {
  await connection();
  const rows = await db.query.tickets.findMany({
    where: and(eq(tickets.published, true), eq(tickets.day, day)),
    orderBy: [desc(tickets.featured), asc(tickets.id)],
  });
  return hydrateTickets(rows);
});

export async function getTicket(id: number): Promise<TicketView | null> {
  await connection();
  const row = await db.query.tickets.findFirst({ where: and(eq(tickets.id, id), eq(tickets.published, true)) });
  return row ? (await hydrateTickets([row]))[0] : null;
}

export async function listTickets(limit = 20, offset = 0): Promise<TicketView[]> {
  await connection();
  const rows = await db.query.tickets.findMany({
    where: eq(tickets.published, true),
    orderBy: [desc(tickets.day), desc(tickets.featured), desc(tickets.id)],
    limit,
    offset,
  });
  return hydrateTickets(rows);
}

/* ---------- ჰერო ---------- */

export type Hero =
  | { kind: "ticket"; ticket: TicketView }
  | { kind: "position"; position: PositionView }
  | { kind: "none" };

/** დღის ბილეთი → დღის პოზიცია → ბოლო დღის ბილეთი */
export async function getHero(day: string): Promise<Hero> {
  await connection();
  const featuredTicket = await db.query.tickets.findFirst({
    where: and(eq(tickets.published, true), eq(tickets.featured, true), eq(tickets.day, day)),
    orderBy: [desc(tickets.id)],
  });
  if (featuredTicket) return { kind: "ticket", ticket: (await hydrateTickets([featuredTicket]))[0] };

  const [from, to] = dayRange(day);
  const fp = await loadPositions({
    where: and(eq(positions.published, true), eq(positions.featured, true), gte(positions.kickoff, from), lt(positions.kickoff, to)),
    orderBy: [asc(positions.kickoff)],
    limit: 1,
  });
  if (fp[0]) return { kind: "position", position: (await hydratePositions(fp))[0] };

  const last = await db.query.tickets.findFirst({
    where: and(eq(tickets.published, true), eq(tickets.featured, true), lt(tickets.day, day)),
    orderBy: [desc(tickets.day), desc(tickets.id)],
  });
  if (last) return { kind: "ticket", ticket: (await hydrateTickets([last]))[0] };
  return { kind: "none" };
}

/* ---------- განხილვები ---------- */

export type ArticleCard = {
  id: number;
  slug: string;
  title: string;
  excerpt: string | null;
  cover: string | null;
  publishedAt: Date;
  commentCount: number;
  match: { home: TeamLite; away: TeamLite; kickoff: Date; competition: string | null } | null;
};

export async function listArticles(limit = 12, offset = 0): Promise<ArticleCard[]> {
  await connection();
  const rows = await db.query.articles.findMany({
    where: eq(articles.published, true),
    orderBy: [desc(articles.publishedAt)],
    limit,
    offset,
    columns: { body: false },
    with: { position: { with: { homeTeam: teamCols, awayTeam: teamCols } } },
  });
  const ids = rows.map((r) => r.id);
  const counts = ids.length
    ? await db
        .select({ id: comments.articleId, n: count() })
        .from(comments)
        .where(and(inArray(comments.articleId, ids), eq(comments.hidden, false)))
        .groupBy(comments.articleId)
    : [];
  const cm = new Map(counts.map((c) => [c.id, c.n]));
  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    excerpt: r.excerpt,
    cover: r.cover,
    publishedAt: r.publishedAt,
    commentCount: cm.get(r.id) ?? 0,
    match: r.position
      ? { home: r.position.homeTeam, away: r.position.awayTeam, kickoff: r.position.kickoff, competition: r.position.competition }
      : null,
  }));
}

export async function getArticle(slug: string) {
  await connection();
  const a = await db.query.articles.findFirst({
    where: and(eq(articles.slug, slug), eq(articles.published, true)),
    with: {
      comments: { where: eq(comments.hidden, false), orderBy: [asc(comments.createdAt)], columns: { visitorId: false } },
    },
  });
  if (!a) return null;
  const position = a.positionId ? await getPosition(a.positionId) : null;
  return { ...a, position };
}

export async function bumpArticleViews(id: number) {
  await db.update(articles).set({ views: sql`${articles.views} + 1` }).where(eq(articles.id, id));
}

/* ---------- სტატისტიკა ---------- */

export type Stats = { won: number; lost: number; voided: number; hitRate: number | null; avgWonOdds: number | null; days: number };

export async function getStats(days = 30): Promise<Stats> {
  await connection();
  const since = new Date(Date.now() - days * 86_400_000);
  const [r] = await db
    .select({
      won: sql<number>`count(*) filter (where ${positions.status} = 'WON')::int`,
      lost: sql<number>`count(*) filter (where ${positions.status} = 'LOST')::int`,
      voided: sql<number>`count(*) filter (where ${positions.status} = 'VOID')::int`,
      avgWonOdds: sql<string | null>`avg(${positions.odds}) filter (where ${positions.status} = 'WON')`,
    })
    .from(positions)
    .where(and(eq(positions.published, true), gte(positions.kickoff, since)));
  const settled = r.won + r.lost;
  return {
    won: r.won,
    lost: r.lost,
    voided: r.voided,
    hitRate: settled ? (r.won / settled) * 100 : null,
    avgWonOdds: r.avgWonOdds == null ? null : Number(r.avgWonOdds),
    days,
  };
}

/** დღეები, რომლებზეც პოზიციები არსებობს (დღის გადამრთველისთვის) */
export async function getActiveDays(around: string, span = 7): Promise<string[]> {
  await connection();
  const rows = await db.execute<{ d: string }>(sql`
    select distinct to_char(${positions.kickoff} at time zone 'Asia/Tbilisi', 'YYYY-MM-DD') as d
    from ${positions}
    where ${positions.published} = true
      and ${positions.kickoff} >= (${around}::date - ${span}::int)::timestamp at time zone 'Asia/Tbilisi'
      and ${positions.kickoff} <  (${around}::date + ${span + 1}::int)::timestamp at time zone 'Asia/Tbilisi'
    order by d`);
  return rows.rows.map((r) => r.d);
}

