import type { Metadata } from "next";
import Link from "next/link";
import { TicketSlip } from "@/components/TicketSlip";
import { listTickets } from "@/lib/queries";

export const metadata: Metadata = { title: "ბილეთები" };
const PER = 12;

export default async function Page({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const page = Math.max(1, Number((await searchParams).p) || 1);
  const tickets = await listTickets(PER + 1, (page - 1) * PER);
  const hasNext = tickets.length > PER;
  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <div className="eyebrow">პოზიციების ერთობლიობა · ჯამური კოეფიციენტი</div>
          <h1 className="h-display">ბილეთები</h1>
        </div>
      </div>
      <section className="section">
        <div className="wrap">
          {tickets.length ? (
            <div className="ticket-grid">
              {tickets.slice(0, PER).map((t) => (
                <TicketSlip key={t.id} t={t} compact />
              ))}
            </div>
          ) : (
            <p className="empty">ბილეთები ჯერ არ არის.</p>
          )}
          <div className="pager">
            {page > 1 ? <Link className="btn ghost sm" href={`/biletebi?p=${page - 1}`}>← ახალი</Link> : null}
            {hasNext ? <Link className="btn ghost sm" href={`/biletebi?p=${page + 1}`}>ძველი →</Link> : null}
          </div>
        </div>
      </section>
    </>
  );
}
