import Link from "next/link";
import { desc } from "drizzle-orm";
import { db, schema } from "@/db";
import { fmtOdds, fmtPct, STATUS_LABEL, ticketOdds, ticketProbability, ticketStatus } from "@/lib/odds";
import { dayKey, formatDay } from "@/lib/time";
import { toggleFeaturedTicket } from "../../actions";

export default async function Page({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const { d } = await searchParams;
  const list = await db.query.tickets.findMany({
    orderBy: [desc(schema.tickets.day), desc(schema.tickets.id)],
    limit: 60,
    with: { items: { with: { position: { columns: { odds: true, confidence: true, status: true } } } } },
  });
  return (
    <>
      <div className="admin-head">
        <h1>ბილეთები</h1>
        <Link className="btn accent" href={`/admin/tickets/new?d=${d ?? dayKey()}`}>
          + ახალი ბილეთი
        </Link>
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>№</th>
              <th>დღე</th>
              <th>სათაური</th>
              <th>პოზ.</th>
              <th>ჯამ. კოეფ.</th>
              <th>ალბ.</th>
              <th>სტატუსი</th>
              <th>დღის</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {list.map((t) => {
              const legs = t.items.map((i) => ({ odds: Number(i.position.odds), confidence: i.position.confidence == null ? null : Number(i.position.confidence), status: i.position.status }));
              return (
                <tr key={t.id} style={t.published ? undefined : { opacity: 0.5 }}>
                  <td className="num muted">{t.id}</td>
                  <td>{formatDay(t.day)}</td>
                  <td>{t.title ?? <span className="muted">—</span>}</td>
                  <td className="num">{legs.length}</td>
                  <td className="num">
                    <b>{fmtOdds(ticketOdds(legs))}</b>
                  </td>
                  <td className="num muted">{fmtPct(ticketProbability(legs))}</td>
                  <td>
                    <span className="status" data-s={ticketStatus(legs)}>
                      {STATUS_LABEL[ticketStatus(legs)]}
                    </span>
                  </td>
                  <td>
                    <form action={toggleFeaturedTicket}>
                      <input type="hidden" name="id" value={t.id} />
                      <button className={t.featured ? "btn accent sm" : "btn ghost sm"}>{t.featured ? "★" : "☆"}</button>
                    </form>
                  </td>
                  <td>
                    <div className="actions">
                      <Link className="btn ghost sm" href={`/admin/tickets/${t.id}`}>
                        რედაქტ.
                      </Link>
                      <Link className="btn ghost sm" href={`/biletebi/${t.id}`} target="_blank">
                        ↗
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
            {list.length === 0 ? (
              <tr>
                <td colSpan={9} className="muted">
                  ბილეთები ჯერ არ არის.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <p className="muted" style={{ fontSize: 12, marginTop: 10 }}>
        ბილეთის სტატუსი ავტომატურად ითვლება მისი პოზიციების შედეგებიდან.
      </p>
    </>
  );
}
