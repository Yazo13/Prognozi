import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { AdminForm } from "@/components/admin/AdminForm";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { db, schema } from "@/db";
import { deletePosition, savePosition } from "../../../actions";
import { dayKey, toLocalInput } from "@/lib/time";
import { PositionFields } from "../PositionFields";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const p = Number.isInteger(id)
    ? await db.query.positions.findFirst({ where: eq(schema.positions.id, id), with: { homeTeam: true, awayTeam: true } })
    : null;
  if (!p) notFound();
  return (
    <>
      <div className="admin-head">
        <div>
          <Link href={`/admin/positions?d=${dayKey(p.kickoff)}`} className="eyebrow">
            ← პოზიციები
          </Link>
          <h1>
            {p.homeTeam.name} — {p.awayTeam.name}
          </h1>
        </div>
        <form action={deletePosition}>
          <input type="hidden" name="id" value={p.id} />
          <ConfirmButton message="პოზიცია წაიშლება ბილეთებიდანაც. გავაგრძელო?">წაშლა</ConfirmButton>
        </form>
      </div>
      <div className="panel">
        <AdminForm action={savePosition}>
          <input type="hidden" name="id" value={p.id} />
          <PositionFields
            d={{
              kickoff: toLocalInput(p.kickoff),
              competition: p.competition,
              home: p.homeTeam.name,
              away: p.awayTeam.name,
              market: p.market,
              pick: p.pick,
              odds: p.odds,
              confidence: p.confidence,
              note: p.note,
              featured: p.featured,
              published: p.published,
            }}
          />
        </AdminForm>
      </div>
    </>
  );
}
