import { and, asc, gte, lt } from "drizzle-orm";
import { AdminForm } from "@/components/admin/AdminForm";
import { TicketBuilder } from "@/components/admin/TicketBuilder";
import { db, schema } from "@/db";
import { dayRange, formatTime } from "@/lib/time";
import { saveTicket } from "../../actions";

type Defaults = { id?: number; title?: string | null; note?: string | null; featured?: boolean; published?: boolean; positionIds?: number[] };

export async function TicketForm({ day, d = {} }: { day: string; d?: Defaults }) {
  const [from, to] = dayRange(day);
  const list = await db.query.positions.findMany({
    where: and(gte(schema.positions.kickoff, from), lt(schema.positions.kickoff, to)),
    with: { homeTeam: true, awayTeam: true },
    orderBy: [asc(schema.positions.kickoff)],
  });
  const builder = list.map((p) => ({
    id: p.id,
    time: formatTime(p.kickoff),
    match: `${p.homeTeam.name} — ${p.awayTeam.name}`,
    pick: p.pick,
    odds: Number(p.odds),
    confidence: p.confidence == null ? null : Number(p.confidence),
  }));
  return (
    <AdminForm action={saveTicket} submitLabel={d.id ? "შენახვა" : "ბილეთის შექმნა"}>
      {d.id ? <input type="hidden" name="id" value={d.id} /> : null}
      <input type="hidden" name="day" value={day} />
      <div className="grid-2" style={{ marginBottom: 20 }}>
        <label className="field">
          <span>სათაური</span>
          <input className="input" name="title" maxLength={120} defaultValue={d.title ?? ""} placeholder="მაგ.: შაბათის ექსპრესი" />
        </label>
        <label className="field">
          <span>შენიშვნა</span>
          <input className="input" name="note" maxLength={600} defaultValue={d.note ?? ""} />
        </label>
        <div className="span-all" style={{ display: "flex", gap: 24 }}>
          <label className="check">
            <input type="checkbox" name="featured" defaultChecked={d.featured ?? !d.id} /> დღის ბილეთი (ჰეროში)
          </label>
          <label className="check">
            <input type="checkbox" name="published" defaultChecked={d.published ?? true} /> გამოქვეყნებული
          </label>
        </div>
      </div>
      <TicketBuilder positions={builder} initial={d.positionIds} />
    </AdminForm>
  );
}
