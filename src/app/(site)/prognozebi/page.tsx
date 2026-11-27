import type { Metadata } from "next";
import Link from "next/link";
import { PositionRow } from "@/components/PositionRow";
import { TicketSlip } from "@/components/TicketSlip";
import { getActiveDays, getPositionsByDay, getTicketsByDay } from "@/lib/queries";
import { dayKey, formatDay, formatDayLong, isDayKey, relativeDayLabel, shiftDay, weekdayShort } from "@/lib/time";

export const metadata: Metadata = { title: "პროგნოზები" };

export default async function Page({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const { d } = await searchParams;
  const today = dayKey();
  const day = isDayKey(d) ? d : today;
  const [positions, tickets, active] = await Promise.all([getPositionsByDay(day), getTicketsByDay(day), getActiveDays(day, 3)]);
  const strip = Array.from({ length: 7 }, (_, i) => shiftDay(day, i - 3));
  const activeSet = new Set(active);

  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <div className="row">
            <div>
              <div className="eyebrow">{formatDayLong(day)}</div>
              <h1 className="h-display">პროგნოზები</h1>
            </div>
            <nav className="days" aria-label="დღეები">
              {strip.map((k) => (
                <Link key={k} href={k === today ? "/prognozebi" : `/prognozebi?d=${k}`} aria-current={k === day ? "date" : undefined} data-has={activeSet.has(k)}>
                  <span>{relativeDayLabel(k, today)}</span>
                  <small>{relativeDayLabel(k, today) === formatDay(k) ? weekdayShort(k) : formatDay(k)}</small>
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </div>
      <section className="section">
        <div className="wrap two-col">
          <div>
            <div className="section-head">
              <h2 className="h-section">პოზიციები · {positions.length}</h2>
            </div>
            {positions.length ? (
              <div className="pos-list">
                {positions.map((p) => (
                  <PositionRow key={p.id} p={p} />
                ))}
              </div>
            ) : (
              <p className="empty">ამ დღისთვის პოზიციები არ არის.</p>
            )}
          </div>
          <aside>
            <div className="section-head">
              <h2 className="h-section">ბილეთები</h2>
            </div>
            {tickets.length ? (
              <div style={{ display: "grid", gap: 20 }}>
                {tickets.map((t) => (
                  <TicketSlip key={t.id} t={t} compact />
                ))}
              </div>
            ) : (
              <p className="empty">ბილეთი არ არის.</p>
            )}
          </aside>
        </div>
      </section>
    </>
  );
}
