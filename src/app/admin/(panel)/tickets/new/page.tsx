import Link from "next/link";
import { dayKey, formatDayLong, isDayKey } from "@/lib/time";
import { TicketForm } from "../TicketForm";

export default async function Page({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const { d } = await searchParams;
  const day = isDayKey(d) ? d : dayKey();
  return (
    <>
      <div className="admin-head">
        <div>
          <Link href={`/admin/tickets?d=${day}`} className="eyebrow">
            ← ბილეთები
          </Link>
          <h1>ახალი ბილეთი</h1>
        </div>
        <form style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <span className="muted" style={{ fontSize: 13 }}>{formatDayLong(day)}</span>
          <input className="input" type="date" name="d" defaultValue={day} style={{ width: 160, padding: "6px 8px" }} />
          <button className="btn ghost sm">შეცვლა</button>
        </form>
      </div>
      <div className="panel">
        <TicketForm day={day} />
      </div>
    </>
  );
}
