import Link from "next/link";
import type { ArticleCard as A } from "@/lib/queries";
import { formatDay, dayKey } from "@/lib/time";
import { Crest } from "./Crest";

export function ArticleCard({ a }: { a: A }) {
  return (
    <Link href={`/ganxilvebi/${a.slug}`} className="art-card">
      <div className="art-cover">
        {a.cover ? <img src={a.cover} alt="" loading="lazy" decoding="async" /> : null}
        {a.match ? (
          <span className="match-chip">
            <Crest team={a.match.home} size={18} />
            <Crest team={a.match.away} size={18} />
            <span>{formatDay(dayKey(a.match.kickoff))}</span>
          </span>
        ) : null}
      </div>
      <h3>{a.title}</h3>
      {a.excerpt ? <p>{a.excerpt}</p> : null}
      <div className="art-meta">
        <span>{formatDay(dayKey(a.publishedAt))}</span>
        <span>კომენტარი: {a.commentCount}</span>
      </div>
    </Link>
  );
}
