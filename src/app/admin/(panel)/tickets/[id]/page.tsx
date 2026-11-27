import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { db, schema } from "@/db";
import { formatDayLong } from "@/lib/time";
import { deleteTicket } from "../../../actions";
import { TicketForm } from "../TicketForm";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const t = Number.isInteger(id)
    ? await db.query.tickets.findFirst({ where: eq(schema.tickets.id, id), with: { items: { orderBy: [asc(schema.ticketItems.order)] } } })
    : null;
  if (!t) notFound();
  return (
    <>
      <div className="admin-head">
        <div>
          <Link href={`/admin/tickets?d=${t.day}`} className="eyebrow">
            ← ბილეთები · {formatDayLong(t.day)}
          </Link>
          <h1>ბილეთი №{t.id}</h1>
        </div>
        <form action={deleteTicket}>
          <input type="hidden" name="id" value={t.id} />
          <ConfirmButton>წაშლა</ConfirmButton>
        </form>
      </div>
      <div className="panel">
        <TicketForm
          day={t.day}
          d={{ id: t.id, title: t.title, note: t.note, featured: t.featured, published: t.published, positionIds: t.items.map((i) => i.positionId) }}
        />
      </div>
    </>
  );
}
