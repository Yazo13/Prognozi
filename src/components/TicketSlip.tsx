import Link from "next/link";
import type { TicketView } from "@/lib/queries";
import { fmtOdds } from "@/lib/odds";
import { formatDay, formatTime } from "@/lib/time";
import { Probability } from "./Probability";
import { Reactions } from "./Reactions";
import { Status } from "./Status";

export function TicketSlip({ t, compact = false, link = true }: { t: TicketView; compact?: boolean; link?: boolean }) {
  return (
    <div className="slip">
      <div className={`slip-body${compact ? " compact" : ""}`}>
        <div className="slip-head">
          <div>
            <div className="eyebrow">{t.featured ? "დღის ბილეთი" : "ბილეთი"} · №{String(t.id).padStart(4, "0")}</div>
            {t.title ? <div style={{ fontWeight: 600, marginTop: 4 }}>{t.title}</div> : null}
          </div>
          <span className="eyebrow">{formatDay(t.day)}</span>
        </div>
        <ol className="slip-legs">
          {t.legs.map((l) => (
            <li className="slip-leg" key={l.id} data-status={l.status}>
              <span className="match">
                {l.home.name} — {l.away.name}
              </span>
              <b className="odds num">{fmtOdds(l.odds)}</b>
              <span className="pick">
                <span className="num">{formatTime(l.kickoff)}</span>·<span>{l.pick}</span>
                {l.status !== "PENDING" ? <Status s={l.status} /> : null}
              </span>
            </li>
          ))}
        </ol>
        <div className="slip-total">
          <div>
            <div className="eyebrow">
              ჯამური კოეფიციენტი
            </div>
            <div className="big num">
              <small>×</small>
              {fmtOdds(t.totalOdds)}
            </div>
          </div>
          <Status s={t.status} />
        </div>
        <div className="slip-prob">
          <Probability value={t.probability} label={`დაჯდომის ალბათობა · ${t.legs.length} პოზიცია`} />
        </div>
        <div className="slip-foot">
          <Reactions target="ticket" id={t.id} initial={t.reactions} />
          {link ? (
            <Link href={`/biletebi/${t.id}`} className="slip-link">
              დეტალურად →
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
