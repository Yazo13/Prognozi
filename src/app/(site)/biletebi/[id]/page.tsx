import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PositionRow } from "@/components/PositionRow";
import { TicketSlip } from "@/components/TicketSlip";
import { fmtOdds } from "@/lib/odds";
import { getTicket } from "@/lib/queries";
import { formatDayLong } from "@/lib/time";

type Props = { params: Promise<{ id: string }> };

async function load(params: Props["params"]) {
  const id = Number((await params).id);
  return Number.isInteger(id) && id > 0 ? getTicket(id) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await load(params);
  return t ? { title: `${t.title ?? "ბილეთი"} · ×${fmtOdds(t.totalOdds)}` } : {};
}

export default async function Page({ params }: Props) {
  const t = await load(params);
  if (!t) notFound();
  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <div className="eyebrow">{formatDayLong(t.day)}</div>
          <h1 className="h-display">{t.title ?? `ბილეთი №${t.id}`}</h1>
        </div>
      </div>
      <section className="section">
        <div className="wrap two-col">
          <div>
            <div className="section-head">
              <h2 className="h-section">პოზიციები · {t.legs.length}</h2>
            </div>
            <div className="pos-list">
              {t.legs.map((p) => (
                <PositionRow key={p.id} p={p} />
              ))}
            </div>
            {t.note ? <p className="prose" style={{ marginTop: 24 }}>{t.note}</p> : null}
          </div>
          <aside>
            <TicketSlip t={t} link={false} />
          </aside>
        </div>
      </section>
    </>
  );
}
