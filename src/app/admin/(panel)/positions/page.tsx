import Link from "next/link";
import { and, asc, gte, lt } from "drizzle-orm";
import { db, schema } from "@/db";
import { fmtOdds, fmtPct, positionProbability, STATUS_LABEL } from "@/lib/odds";
import { dayKey, dayRange, formatDayLong, formatTime, isDayKey, shiftDay } from "@/lib/time";
import { settlePosition, toggleFeaturedPosition } from "../../actions";

const { positions } = schema;

export default async function Page({ searchParams }: { searchParams: Promise<{ d?: string; added?: string }> }) {
  const { d, added } = await searchParams;
  const day = isDayKey(d) ? d : dayKey();
  const [from, to] = dayRange(day);
  const list = await db.query.positions.findMany({
    where: and(gte(positions.kickoff, from), lt(positions.kickoff, to)),
    with: { homeTeam: true, awayTeam: true },
    orderBy: [asc(positions.kickoff), asc(positions.id)],
  });

  return (
    <>
      <div className="admin-head">
        <div>
          <div className="eyebrow">{formatDayLong(day)}</div>
          <h1>პოზიციები</h1>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <Link className="btn ghost sm" href={`/admin/positions?d=${shiftDay(day, -1)}`}>
            ←
          </Link>
          <form style={{ display: "flex", gap: 6 }}>
            <input className="input" type="date" name="d" defaultValue={day} style={{ width: 160, padding: "6px 8px" }} />
            <button className="btn ghost sm">გადასვლა</button>
          </form>
          <Link className="btn ghost sm" href={`/admin/positions?d=${shiftDay(day, 1)}`}>
            →
          </Link>
          <Link className="btn accent" href={`/admin/positions/new?d=${day}`}>
            + დამატება
          </Link>
          <Link className="btn ghost" href={`/admin/tickets/new?d=${day}`}>
            ბილეთის აწყობა
          </Link>
        </div>
      </div>

      {added ? <p className="notice">ჩაიტვირთა {added} პოზიცია.</p> : null}

      <div className="table-wrap" style={{ marginTop: 16 }}>
        <table className="table">
          <thead>
            <tr>
              <th>დრო</th>
              <th>მატჩი</th>
              <th>პროგნოზი</th>
              <th>კოეფ.</th>
              <th>ალბ.</th>
              <th>დღის</th>
              <th>შედეგი</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {list.map((p) => {
              const odds = Number(p.odds);
              const conf = p.confidence == null ? null : Number(p.confidence);
              return (
                <tr key={p.id} id={`p${p.id}`} style={p.published ? undefined : { opacity: 0.5 }}>
                  <td className="num">{formatTime(p.kickoff)}</td>
                  <td>
                    <b>{p.homeTeam.name}</b> — <b>{p.awayTeam.name}</b>
                    <div className="muted" style={{ fontSize: 12 }}>
                      {p.competition}
                      {p.published ? "" : " · დამალული"}
                    </div>
                  </td>
                  <td>
                    {p.pick}
                    {p.market ? (
                      <div className="muted" style={{ fontSize: 12 }}>
                        {p.market}
                      </div>
                    ) : null}
                  </td>
                  <td className="num">
                    <b>{fmtOdds(odds)}</b>
                  </td>
                  <td className="num muted" title={conf != null ? "ანალიტიკოსის შეფასება" : "100 / კოეფ."}>
                    {fmtPct(positionProbability({ odds, confidence: conf }))}
                    {conf != null ? "*" : ""}
                  </td>
                  <td>
                    <form action={toggleFeaturedPosition}>
                      <input type="hidden" name="id" value={p.id} />
                      <button className={p.featured ? "btn accent sm" : "btn ghost sm"} title="დღის პოზიცია ჰეროში">
                        {p.featured ? "★" : "☆"}
                      </button>
                    </form>
                  </td>
                  <td>
                    <form action={settlePosition} className="inline-form">
                      <input type="hidden" name="id" value={p.id} />
                      <select className="select" name="status" defaultValue={p.status}>
                        {(Object.keys(STATUS_LABEL) as (keyof typeof STATUS_LABEL)[]).map((s) => (
                          <option key={s} value={s}>
                            {STATUS_LABEL[s]}
                          </option>
                        ))}
                      </select>
                      <input className="input num" name="score" defaultValue={p.score ?? ""} placeholder="2:1" style={{ width: 64 }} maxLength={12} />
                      <button className="btn ghost sm">✓</button>
                    </form>
                  </td>
                  <td>
                    <div className="actions">
                      <Link className="btn ghost sm" href={`/admin/positions/${p.id}`}>
                        რედაქტ.
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
            {list.length === 0 ? (
              <tr>
                <td colSpan={8} className="muted">
                  ამ დღეს პოზიციები არ არის.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <p className="muted" style={{ fontSize: 12, marginTop: 10 }}>
        * ალბათობა ანალიტიკოსის შეფასებიდან. სხვა შემთხვევაში = 100 / კოეფიციენტი.
      </p>
    </>
  );
}
