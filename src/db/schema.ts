import { relations, sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
  check,
} from "drizzle-orm/pg-core";

export const pickStatus = pgEnum("pick_status", ["PENDING", "WON", "LOST", "VOID"]);
export type PickStatus = (typeof pickStatus.enumValues)[number];

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/** გუნდების ბაზა */
export const teams = pgTable("teams", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  shortName: text("short_name"),
  country: text("country"),
  /** /media/... ბილიკი ატვირთული ლოგოსთვის */
  logo: text("logo"),
  ...timestamps,
});

/** პოზიცია — ერთი მატჩის პროგნოზი */
export const positions = pgTable(
  "positions",
  {
    id: serial("id").primaryKey(),
    kickoff: timestamp("kickoff", { withTimezone: true }).notNull(),
    competition: text("competition"),
    homeTeamId: integer("home_team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "restrict" }),
    awayTeamId: integer("away_team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "restrict" }),
    /** ბაზარი: „მატჩის შედეგი“, „ტოტალი“ … */
    market: text("market"),
    /** პროგნოზი: „ორივე გაიტანს“ … */
    pick: text("pick").notNull(),
    odds: numeric("odds", { precision: 7, scale: 2 }).notNull(),
    /** ანალიტიკოსის შეფასება (%) — თუ ცარიელია, ალბათობა კოეფიციენტიდან ითვლება */
    confidence: numeric("confidence", { precision: 5, scale: 2 }),
    note: text("note"),
    status: pickStatus("status").notNull().default("PENDING"),
    score: text("score"),
    /** დღის პოზიცია (ჰეროში) */
    featured: boolean("featured").notNull().default(false),
    published: boolean("published").notNull().default(true),
    ...timestamps,
  },
  (t) => [
    index("positions_kickoff_idx").on(t.kickoff),
    index("positions_status_idx").on(t.status),
    check("positions_odds_check", sql`${t.odds} >= 1`),
  ],
);

/** ბილეთი — რამდენიმე პოზიციის ერთობლიობა */
export const tickets = pgTable(
  "tickets",
  {
    id: serial("id").primaryKey(),
    title: text("title"),
    /** დღე (თბილისის დროით), რომელსაც ბილეთი ეკუთვნის */
    day: date("day").notNull(),
    note: text("note"),
    /** დღის ბილეთი (ჰეროში) */
    featured: boolean("featured").notNull().default(false),
    published: boolean("published").notNull().default(true),
    ...timestamps,
  },
  (t) => [index("tickets_day_idx").on(t.day)],
);

export const ticketItems = pgTable(
  "ticket_items",
  {
    ticketId: integer("ticket_id")
      .notNull()
      .references(() => tickets.id, { onDelete: "cascade" }),
    positionId: integer("position_id")
      .notNull()
      .references(() => positions.id, { onDelete: "cascade" }),
    order: integer("order").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.ticketId, t.positionId] })],
);

/** თამაშის დეტალური განხილვა */
export const articles = pgTable(
  "articles",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    excerpt: text("excerpt"),
    cover: text("cover"),
    body: text("body").notNull(),
    positionId: integer("position_id").references(() => positions.id, { onDelete: "set null" }),
    published: boolean("published").notNull().default(true),
    publishedAt: timestamp("published_at", { withTimezone: true }).notNull().defaultNow(),
    views: integer("views").notNull().default(0),
    ...timestamps,
  },
  (t) => [index("articles_published_at_idx").on(t.publishedAt)],
);

export const comments = pgTable(
  "comments",
  {
    id: serial("id").primaryKey(),
    articleId: integer("article_id")
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    author: text("author").notNull(),
    body: text("body").notNull(),
    visitorId: text("visitor_id").notNull(),
    hidden: boolean("hidden").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("comments_article_idx").on(t.articleId, t.createdAt),
    index("comments_visitor_idx").on(t.visitorId, t.createdAt),
  ],
);

/** ლაიქი (+1) / დისლაიქი (-1) პოზიციაზე ან ბილეთზე */
export const reactions = pgTable(
  "reactions",
  {
    id: serial("id").primaryKey(),
    visitorId: text("visitor_id").notNull(),
    value: integer("value").notNull(),
    positionId: integer("position_id").references(() => positions.id, { onDelete: "cascade" }),
    ticketId: integer("ticket_id").references(() => tickets.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("reactions_visitor_position_uq").on(t.visitorId, t.positionId),
    uniqueIndex("reactions_visitor_ticket_uq").on(t.visitorId, t.ticketId),
    index("reactions_position_idx").on(t.positionId),
    index("reactions_ticket_idx").on(t.ticketId),
    check("reactions_value_check", sql`${t.value} in (-1, 1)`),
    check(
      "reactions_target_check",
      sql`(${t.positionId} is null) <> (${t.ticketId} is null)`,
    ),
  ],
);

/** საიტის პარამეტრები — ერთი ჩანაწერი (id = 1) */
export const settings = pgTable("settings", {
  id: integer("id").primaryKey().default(1),
  siteName: text("site_name").notNull().default("შენი პროგნოზი"),
  /** ძირითადი აქცენტი (ლურჯი) */
  accent: text("accent").notNull().default("#2F6BFF"),
  sponsorActive: boolean("sponsor_active").notNull().default(false),
  sponsorName: text("sponsor_name"),
  sponsorUrl: text("sponsor_url"),
  sponsorLogo: text("sponsor_logo"),
  /** სპონსორის ფერი — აქტიური სპონსორისას ცვლის აქცენტს მთელ საიტზე */
  sponsorAccent: text("sponsor_accent"),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

/* ---------- relations ---------- */

export const teamsRelations = relations(teams, ({ many }) => ({
  homePositions: many(positions, { relationName: "home" }),
  awayPositions: many(positions, { relationName: "away" }),
}));

export const positionsRelations = relations(positions, ({ one, many }) => ({
  homeTeam: one(teams, { fields: [positions.homeTeamId], references: [teams.id], relationName: "home" }),
  awayTeam: one(teams, { fields: [positions.awayTeamId], references: [teams.id], relationName: "away" }),
  ticketItems: many(ticketItems),
  articles: many(articles),
}));

export const ticketsRelations = relations(tickets, ({ many }) => ({
  items: many(ticketItems),
}));

export const ticketItemsRelations = relations(ticketItems, ({ one }) => ({
  ticket: one(tickets, { fields: [ticketItems.ticketId], references: [tickets.id] }),
  position: one(positions, { fields: [ticketItems.positionId], references: [positions.id] }),
}));

export const articlesRelations = relations(articles, ({ one, many }) => ({
  position: one(positions, { fields: [articles.positionId], references: [positions.id] }),
  comments: many(comments),
}));

export const commentsRelations = relations(comments, ({ one }) => ({
  article: one(articles, { fields: [comments.articleId], references: [articles.id] }),
}));

export type Team = typeof teams.$inferSelect;
export type Position = typeof positions.$inferSelect;
export type Ticket = typeof tickets.$inferSelect;
export type Article = typeof articles.$inferSelect;
export type Comment = typeof comments.$inferSelect;
export type Settings = typeof settings.$inferSelect;
