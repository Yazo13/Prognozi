/**
 * სადემონსტრაციო მონაცემები: გუნდები (placeholder ლოგოებით), პოზიციები გუშინ/დღეს/ხვალ,
 * ბილეთები, განხილვები, კომენტარები და რეაქციები.
 *
 *   npm run db:seed            — მხოლოდ ცარიელ ბაზაში
 *   npm run db:seed -- --force — წაშლის არსებულ კონტენტს და თავიდან შეავსებს
 *
 * ლოგოები წმინდა placeholder-ებია (არა რეალური კლუბების ემბლემები).
 */
import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";
import pg from "pg";
import * as schema from "../src/db/schema";
import { dayKey, shiftDay } from "../src/lib/time";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema });
const UPLOAD = path.resolve(process.env.UPLOAD_DIR ?? "./uploads");
const ASSETS = path.resolve("scripts/demo-assets");

const TEAMS: [string, string, string][] = [
  ["დინამო თბილისი", "DIN", "საქართველო"],
  ["დინამო ბათუმი", "DBT", "საქართველო"],
  ["ტორპედო ქუთაისი", "TOR", "საქართველო"],
  ["იბერია 1999", "IBE", "საქართველო"],
  ["დილა გორი", "DIL", "საქართველო"],
  ["სამგურალი", "SAM", "საქართველო"],
  ["ბარსელონა", "BAR", "ესპანეთი"],
  ["რეალ მადრიდი", "RMA", "ესპანეთი"],
  ["ინტერი", "INT", "იტალია"],
  ["მილანი", "MIL", "იტალია"],
  ["არსენალი", "ARS", "ინგლისი"],
  ["ჩელსი", "CHE", "ინგლისი"],
  ["ლივერპული", "LIV", "ინგლისი"],
  ["მანჩესტერ სიტი", "MCI", "ინგლისი"],
  ["ბაიერნი", "BAY", "გერმანია"],
  ["ბორუსია დორტმუნდი", "BVB", "გერმანია"],
  ["პსჟ", "PSG", "საფრანგეთი"],
  ["ნაპოლი", "NAP", "იტალია"],
];

const at = (day: string, hm: string) => new Date(`${day}T${hm}:00+04:00`);

async function main() {
  const force = process.argv.includes("--force");
  const [{ n }] = (await db.execute<{ n: number }>(sql`select count(*)::int as n from teams`)).rows;
  if (n > 0 && !force) {
    console.log("ბაზა უკვე შევსებულია. თავიდან შესავსებად: npm run db:seed -- --force");
    return;
  }
  await db.execute(sql`truncate reactions, comments, articles, ticket_items, tickets, positions, teams restart identity cascade`);
  await db.insert(schema.settings).values({ id: 1 }).onConflictDoNothing();

  await mkdir(path.join(UPLOAD, "teams"), { recursive: true });
  await mkdir(path.join(UPLOAD, "articles"), { recursive: true });

  const ids: Record<string, number> = {};
  for (const [name, short, country] of TEAMS) {
    const file = `demo-${short.toLowerCase()}.png`;
    await copyFile(path.join(ASSETS, "teams", `${short}.png`), path.join(UPLOAD, "teams", file));
    const [row] = await db
      .insert(schema.teams)
      .values({ name, shortName: short, country, logo: `/media/teams/${file}` })
      .returning({ id: schema.teams.id });
    ids[short] = row.id;
  }

  const today = dayKey();
  const yday = shiftDay(today, -1);
  const tmrw = shiftDay(today, 1);

  type P = [string, string, string, string, string | null, string, number, number | null, (typeof schema.pickStatus.enumValues)[number], string | null, boolean?];
  const rows: P[] = [
    // day, time, home, away, competition→ market, pick, odds, confidence, status, score, featured
    [yday, "19:00", "DIN", "TOR", "მატჩის შედეგი", "დინამოს მოგება", 1.65, null, "WON", "2:0"],
    [yday, "21:00", "IBE", "DIL", "ტოტალი", "ტოტალი 2.5 მეტი", 1.9, null, "LOST", "1:0"],
    [yday, "22:45", "MCI", "LIV", "ორივე გაიტანს", "კი", 1.62, 66, "WON", "2:2"],
    [yday, "22:45", "BAY", "PSG", "მატჩის შედეგი", "ბაიერნის მოგება", 1.95, null, "WON", "3:1"],
    [yday, "23:00", "NAP", "MIL", "ორმაგი შანსი", "X2", 1.8, null, "VOID", null],
    [today, "17:00", "DBT", "SAM", "მატჩის შედეგი", "დინამო ბათუმის მოგება", 1.55, 68, "PENDING", null],
    [today, "19:00", "DIL", "IBE", "ორივე გაიტანს", "კი", 1.85, null, "PENDING", null],
    [today, "22:45", "BAR", "INT", "ტოტალი", "ტოტალი 2.5 მეტი", 1.72, 62, "PENDING", null],
    [today, "22:45", "ARS", "BVB", "მატჩის შედეგი", "არსენალის მოგება", 1.68, null, "PENDING", null, true],
    [today, "23:00", "RMA", "NAP", "ფორა", "რეალი (-1)", 2.1, null, "PENDING", null],
    [today, "23:00", "CHE", "MIL", "ორმაგი შანსი", "1X", 1.4, 74, "PENDING", null],
    [tmrw, "20:00", "LIV", "BAY", "ორივე გაიტანს", "კი", 1.57, null, "PENDING", null],
    [tmrw, "22:45", "PSG", "MCI", "ტოტალი", "ტოტალი 3.5 ნაკლები", 1.6, null, "PENDING", null],
    [tmrw, "22:45", "TOR", "DIN", "მატჩის შედეგი", "X2", 1.45, null, "PENDING", null],
  ];
  const COMP: Record<string, string> = { DIN: "ეროვნული ლიგა", DBT: "ეროვნული ლიგა", TOR: "ეროვნული ლიგა", IBE: "ეროვნული ლიგა", DIL: "ეროვნული ლიგა", SAM: "ეროვნული ლიგა" };
  const inserted = await db
    .insert(schema.positions)
    .values(
      rows.map(([day, hm, h, a, market, pick, odds, conf, status, score, featured]) => ({
        kickoff: at(day, hm),
        competition: COMP[h] ?? "ჩემპიონთა ლიგა",
        homeTeamId: ids[h],
        awayTeamId: ids[a],
        market,
        pick,
        odds: odds.toFixed(2),
        confidence: conf == null ? null : conf.toFixed(2),
        status,
        score,
        featured: featured ?? false,
      })),
    )
    .returning({ id: schema.positions.id });
  const pid = inserted.map((r) => r.id);

  const mkTicket = async (day: string, title: string, featured: boolean, legs: number[]) => {
    const [t] = await db.insert(schema.tickets).values({ day, title, featured }).returning({ id: schema.tickets.id });
    await db.insert(schema.ticketItems).values(legs.map((i, order) => ({ ticketId: t.id, positionId: pid[i], order })));
    return t.id;
  };
  const tYday = await mkTicket(yday, "ჩემპიონთა ლიგის ექსპრესი", true, [0, 2, 3]);
  const tToday = await mkTicket(today, "საღამოს ექსპრესი", true, [7, 8, 10]);
  await mkTicket(today, "ქართული წყვილი", false, [5, 6]);

  const covers = ["cover1.jpg", "cover2.jpg", "cover3.jpg"];
  for (const c of covers) await copyFile(path.join(ASSETS, "articles", c), path.join(UPLOAD, "articles", `demo-${c}`));

  const [a1] = await db
    .insert(schema.articles)
    .values({
      slug: "barselona-interi-gankhilva",
      title: "ბარსელონა — ინტერი: ღია ფეხბურთი თუ ტაქტიკური ჭადრაკი?",
      excerpt: "ორი გუნდი, რომელთაც ბოლო ხუთ მატჩში საშუალოდ 3.2 გოლი აქვთ. რატომ ვთამაშობთ ტოტალ 2.5 მეტს.",
      cover: "/media/articles/demo-cover2.jpg",
      positionId: pid[7],
      publishedAt: at(today, "11:30"),
      body: `ბარსელონა სახლში ბოლო თვეში მაღალი ტემპით თამაშობს: ბურთის ფლობა 64%-ზე მეტია, ხოლო მეტოქის საჯარიმოში შეხებების რაოდენობით ლიგის ლიდერია.

## ინტერის მიდგომა
ინტერი საგარეო მატჩებში ორი ხაზით იცავს და კონტრშეტევაზე იმედოვნებს. თუმცა ბოლო სამ სტუმრად თამაშში მათ ყოველთვის გაუშვეს მინიმუმ ორი გოლი — დაცვის ხაზი მაღალ პრესინგს ცუდად უძლებს.

## რას ვუყურებთ
**ფლანგები.** ბარსას მარჯვენა ფლანგზე ორი-ერთზე სიტუაციები რეგულარულად იქმნება. ინტერის მარცხენა მცველი ბოლო მატჩებში ყველაზე ხშირად დაიჯარიმა.

**სტანდარტები.** ინტერის გოლების მესამედი კუთხურებიდან და საჯარიმოებიდან მოდის — ეს ბარსას სუსტი წერტილია.

## ვერდიქტი
ორივე მხარეს აქვს მიზეზი, რომ შეტევით ითამაშოს. კოეფიციენტი 1.72 ნიშნავს 58%-იან ალბათობას, ჩვენი შეფასებით კი შანსი 62%-ია — ესაა ღირებული პოზიცია.`,
    })
    .returning();

  await db.insert(schema.articles).values([
    {
      slug: "arsenali-borusia-gankhilva",
      title: "არსენალი — ბორუსია: დღის პოზიცია",
      excerpt: "ემირეიტსზე არსენალი ამ სეზონში ჯერ არ დამარცხებულა. დორტმუნდს კი მოთამაშეთა დანაკლისი აქვს.",
      cover: "/media/articles/demo-cover1.jpg",
      positionId: pid[8],
      publishedAt: at(today, "10:00"),
      body: `არსენალი შინ სტაბილურია: ბოლო რვა მატჩში შვიდი მოგება და მხოლოდ ოთხი გაშვებული გოლი.

## დორტმუნდის პრობლემები
ცენტრალური მცველების წყვილი ტრავმების გამო იძულებით შეიცვალა, ხოლო საგარეო ფორმა არასტაბილურია — ბოლო ხუთიდან მხოლოდ ერთი მოგება.

## ვერდიქტი
არსენალის მოგება კოეფიციენტით 1.68. ბილეთში ეს პოზიცია „საყრდენის“ როლს ასრულებს.`,
    },
    {
      slug: "dinamo-torpedo-mimokhilva",
      title: "დინამო — ტორპედო: როგორ დაჯდა გუშინდელი პროგნოზი",
      excerpt: "ორი გოლი პირველ ტაიმში და კონტროლი ბოლომდე — გუშინდელი ბილეთის პირველი პოზიცია.",
      cover: "/media/articles/demo-cover3.jpg",
      positionId: pid[0],
      publishedAt: at(yday, "23:50"),
      body: `დინამომ მატჩი პირველივე წუთიდან გააკონტროლა და შესვენებამდე ორი გოლით დაწინაურდა.

ტორპედომ მეორე ტაიმში ტემპი აუწია, თუმცა კარში მხოლოდ ერთი დარტყმა შეასრულა. ჩვენი პროგნოზი — დინამოს მოგება 1.65 კოეფიციენტით — დაჯდა.`,
    },
  ]);

  await db.insert(schema.comments).values([
    { articleId: a1.id, author: "გიორგი", body: "ინტერი სტუმრად ყოველთვის ცდილობს გოლის გატანას, ტოტალი მეტი სწორი არჩევანია.", visitorId: "00000000-0000-4000-8000-000000000001" },
    { articleId: a1.id, author: "ნიკა", body: "მე ორივე გაიტანს-ს ავიღებდი, უფრო მაღალი კოეფიციენტია.", visitorId: "00000000-0000-4000-8000-000000000002" },
  ]);

  const rx: (typeof schema.reactions.$inferInsert)[] = [];
  const vid = (i: number) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
  for (let i = 1; i <= 23; i++) rx.push({ visitorId: vid(i), value: i <= 19 ? 1 : -1, ticketId: tToday });
  for (let i = 1; i <= 14; i++) rx.push({ visitorId: vid(i), value: i <= 12 ? 1 : -1, ticketId: tYday });
  for (let i = 1; i <= 9; i++) rx.push({ visitorId: vid(i), value: i <= 7 ? 1 : -1, positionId: pid[8] });
  for (let i = 1; i <= 5; i++) rx.push({ visitorId: vid(i), value: i <= 3 ? 1 : -1, positionId: pid[7] });
  await db.insert(schema.reactions).values(rx);

  console.log(`✓ შეივსო: ${TEAMS.length} გუნდი, ${rows.length} პოზიცია, 3 ბილეთი, 3 განხილვა`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
