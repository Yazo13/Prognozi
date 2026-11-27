import Link from "next/link";
import { and, count, eq, gte, lt } from "drizzle-orm";
import { db, schema } from "@/db";
import { fmtOdds } from "@/lib/odds";
import { dayKey, dayRange, formatDayLong, formatTime } from "@/lib/time";

const { positions, tickets, comments, teams } = schema;

export default async function Dashboard() {
  const today = dayKey();
  const [from, to] = dayRange(today);
  const [[todayCount], [teamCount], [commentCount], featuredTicket, overdue] = await Promise.all([
    db.select({ n: count() }).from(positions).where(and(gte(positions.kickoff, from), lt(positions.kickoff, to))),
    db.select({ n: count() }).from(teams),
    db.select({ n: count() }).from(comments).where(gte(comments.createdAt, new Date(Date.now() - 86_400_000))),
    db.query.tickets.findFirst({ where: and(eq(tickets.day, today), eq(tickets.featured, true)) }),
    db.query.positions.findMany({
      where: and(eq(positions.status, "PENDING"), lt(positions.kickoff, new Date(Date.now() - 2.5 * 3600_000))),
      with: { homeTeam: true, awayTeam: true },
      orderBy: (p, { asc }) => [asc(p.kickoff)],
      limit: 20,
    }),
  ]);

  return (
    <>
      <div className="admin-head">
        <div>
          <div className="eyebrow">{formatDayLong(today)}</div>
          <h1>მიმოხილვა</h1>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link className="btn accent" href="/admin/positions/new">
            + პოზიცია
          </Link>
          <Link className="btn ghost" href={`/admin/tickets/new?d=${today}`}>
            + ბილეთი
          </Link>
          <Link className="btn ghost" href="/admin/articles/new">
            + განხილვა
          </Link>
        </div>
      </div>

      <div className="kpis">
        <div>
          <span className="eyebrow">დღის პოზიციები</span>
          <b className="num">{todayCount.n}</b>
        </div>
        <div>
          <span className="eyebrow">დღის ბილეთი</span>
          <b style={{ fontSize: 18, lineHeight: 1.3 }}>{featuredTicket ? `№${featuredTicket.id} ✓` : "არ არის"}</b>
        </div>
        <div>
          <span className="eyebrow">გუნდები ბაზაში</span>
          <b className="num">{teamCount.n}</b>
        </div>
        <div>
          <span className="eyebrow">კომენტარი 24სთ</span>
          <b className="num">{commentCount.n}</b>
        </div>
      </div>

      <div className="panel">
        <h2>შედეგის მოლოდინში · {overdue.length}</h2>
        {overdue.length ? (
          <div className="table-wrap">
            <table className="table">
              <tbody>
                {overdue.map((p) => (
                  <tr key={p.id}>
                    <td className="num muted">{formatTime(p.kickoff)}</td>
                    <td>
                      {p.homeTeam.name} — {p.awayTeam.name}
                    </td>
                    <td className="muted">{p.pick}</td>
                    <td className="num">{fmtOdds(Number(p.odds))}</td>
                    <td className="actions">
                      <Link className="btn ghost sm" href={`/admin/positions?d=${dayKey(p.kickoff)}#p${p.id}`}>
                        შედეგი →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted" style={{ margin: 0 }}>
            ყველა დასრულებულ მატჩს შედეგი აქვს.
          </p>
        )}
      </div>
    </>
  );
}
