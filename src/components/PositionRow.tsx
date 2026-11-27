import Link from "next/link";
import type { PositionView } from "@/lib/queries";
import { fmtOdds } from "@/lib/odds";
import { formatTime } from "@/lib/time";
import { Crest } from "./Crest";
import { Probability } from "./Probability";
import { Reactions } from "./Reactions";
import { Status } from "./Status";

export function PositionRow({ p, compact = false }: { p: PositionView; compact?: boolean }) {
  const [hs, as] = (p.score ?? "").split(/[:\-–]/).map((s) => s.trim());
  return (
    <article className="pos" data-featured={p.featured} data-status={p.status} id={`p${p.id}`}>
      <div className="pos-time">
        <b className="num">{formatTime(p.kickoff)}</b>
      </div>
      <div className="pos-teams">
        <div className="pos-team">
          <Crest team={p.home} size={22} />
          <span>{p.home.name}</span>
          {p.score ? <b className="score num">{hs}</b> : null}
        </div>
        <div className="pos-team">
          <Crest team={p.away} size={22} />
          <span>{p.away.name}</span>
          {p.score ? <b className="score num">{as}</b> : null}
        </div>
        {p.competition ? <div className="pos-comp">{p.competition}</div> : null}
      </div>
      <div className="pos-pick">
        <span className="market">{p.market || "პროგნოზი"}</span>
        <span className="val">{p.pick}</span>
        {p.status !== "PENDING" ? <Status s={p.status} /> : null}
      </div>
      <div className="odds-box num" aria-label={`კოეფიციენტი ${fmtOdds(p.odds)}`}>
        {fmtOdds(p.odds)}
      </div>
      {!compact ? (
        <div className="pos-foot">
          <Probability value={p.probability} analyst={p.confidence != null} label={p.confidence != null ? "ჩვენი შეფასება" : "ალბათობა"} />
          <div className="pos-side">
            {p.articleSlug ? (
              <Link className="pos-link" href={`/ganxilvebi/${p.articleSlug}`}>
                განხილვა →
              </Link>
            ) : null}
            <Reactions target="position" id={p.id} initial={p.reactions} />
          </div>
        </div>
      ) : null}
    </article>
  );
}
