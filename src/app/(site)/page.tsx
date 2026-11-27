import Link from "next/link";
import { Fragment } from "react";
import { Status } from "@/components/Status";
import { ArticleCard } from "@/components/ArticleCard";
import { Crest } from "@/components/Crest";
import { PositionRow } from "@/components/PositionRow";
import { Probability } from "@/components/Probability";
import { Reactions } from "@/components/Reactions";
import { TicketSlip } from "@/components/TicketSlip";
import { fmtOdds, fmtPct } from "@/lib/odds";
import { getHero, getPositionsByDay, getStats, getTicketsByDay, listArticles, type Hero, type PositionView } from "@/lib/queries";
import { dayKey, formatDayLong, formatTime } from "@/lib/time";

export default async function Home() {
  const today = dayKey();
  const [hero, positions, tickets, articles, stats] = await Promise.all([
    getHero(today),
    getPositionsByDay(today),
    getTicketsByDay(today),
    listArticles(3),
    getStats(30),
  ]);
  const heroTicketId = hero.kind === "ticket" ? hero.ticket.id : null;
  const otherTickets = tickets.filter((t) => t.id !== heroTicketId);

  return (
    <>
      <HeroBlock hero={hero} today={today} />

      <section className="section">
        <div className="wrap two-col">
          <div>
            <div className="section-head">
              <h2 className="h-section">დღის პოზიციები</h2>
              <Link className="more" href="/prognozebi">
                ყველა დღე →
              </Link>
            </div>
            {positions.length ? (
              <div className="pos-list">
                {positions.map((p) => (
                  <PositionRow key={p.id} p={p} />
                ))}
              </div>
            ) : (
              <p className="empty">დღევანდელი პოზიციები ჯერ არ ატვირთულა.</p>
            )}
          </div>
          <aside style={{ display: "grid", gap: 32, alignContent: "start" }}>
            <div>
              <div className="section-head">
                <h2 className="h-section">ბოლო {stats.days} დღე</h2>
              </div>
              <div className="stats" style={{ gridTemplateColumns: "repeat(2, 1fr)" }}>
                <div>
                  <span className="eyebrow">დაჯდა</span>
                  <b className="num" style={{ color: "var(--won)" }}>{stats.won}</b>
                </div>
                <div>
                  <span className="eyebrow">წაგებული</span>
                  <b className="num">{stats.lost}</b>
                </div>
                <div style={{ borderLeft: 0, borderTop: "1px solid var(--line-2)" }}>
                  <span className="eyebrow">გამარჯვების %</span>
                  <b className="num">{stats.hitRate == null ? "—" : fmtPct(stats.hitRate)}</b>
                </div>
                <div style={{ borderTop: "1px solid var(--line-2)" }}>
                  <span className="eyebrow">საშ. კოეფ.</span>
                  <b className="num">{stats.avgWonOdds == null ? "—" : fmtOdds(stats.avgWonOdds)}</b>
                </div>
              </div>
            </div>
            {otherTickets.length ? (
              <div>
                <div className="section-head">
                  <h2 className="h-section">დღის ბილეთები</h2>
                </div>
                <div style={{ display: "grid", gap: 20 }}>
                  {otherTickets.map((t) => (
                    <TicketSlip key={t.id} t={t} compact />
                  ))}
                </div>
              </div>
            ) : null}
          </aside>
        </div>
      </section>

      {articles.length ? (
        <section className="section">
          <div className="wrap">
            <div className="section-head">
              <h2 className="h-section">განხილვები</h2>
              <Link className="more" href="/ganxilvebi">
                ყველა →
              </Link>
            </div>
            <div className="art-grid">
              {articles.map((a) => (
                <ArticleCard key={a.id} a={a} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}

function HeroHead({ label, sub, date, right }: { label: string; sub?: string | null; date: string; right?: React.ReactNode }) {
  return (
    <div className="hx-head">
      <div>
        <div className="eyebrow">{date}</div>
        <h1 className="hx-title">
          {label}
          {sub ? <span className="hx-sub"> / {sub}</span> : null}
        </h1>
      </div>
      {right}
    </div>
  );
}

function HeroBlock({ hero, today }: { hero: Hero; today: string }) {
  if (hero.kind === "ticket") {
    const t = hero.ticket;
    const isToday = t.day === today;
    return (
      <section className="hero">
        <div className="wrap">
          <HeroHead
            label={isToday ? "დღის ბილეთი" : "ბოლო ბილეთი"}
            sub={t.title}
            date={`${formatDayLong(t.day)} · ${t.legs.length} მატჩი`}
            right={<Reactions target="ticket" id={t.id} initial={t.reactions} />}
          />
          <div className="hx-eq">
            <div className="hx-legs">
              {t.legs.map((p, i) => (
                <Fragment key={p.id}>
                  {i > 0 ? <span className="hx-op" aria-hidden>×</span> : null}
                  <HeroLeg p={p} />
                </Fragment>
              ))}
              <span className="hx-op" aria-hidden>=</span>
            </div>
            <div className="hx-result">
              <div className="eyebrow">ჯამური კოეფიციენტი</div>
              <div className="hx-total num">{fmtOdds(t.totalOdds)}</div>
              <Probability value={t.probability} label="დაჯდომის ალბათობა" />
              <div className="hx-actions">
                {t.status !== "PENDING" ? <Status s={t.status} /> : <span />}
                <Link className="slip-link" href={`/biletebi/${t.id}`}>
                  ბილეთი →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }
  if (hero.kind === "position") {
    const p = hero.position;
    return (
      <section className="hero">
        <div className="wrap">
          <HeroHead
            label="დღის პოზიცია"
            sub={p.competition}
            date={formatDayLong(today)}
            right={<Reactions target="position" id={p.id} initial={p.reactions} />}
          />
          <div className="hx-eq">
            <div className="hx-duel">
              <div className="hx-side">
                <Crest team={p.home} size={88} />
                <span className="hx-team">{p.home.name}</span>
              </div>
              <div className="hx-mid">
                <span className="num hx-time">{formatTime(p.kickoff)}</span>
                <span className="eyebrow">{p.market || "პროგნოზი"}</span>
                <span className="hx-pick">{p.pick}</span>
              </div>
              <div className="hx-side right">
                <Crest team={p.away} size={88} />
                <span className="hx-team">{p.away.name}</span>
              </div>
            </div>
            <div className="hx-result">
              <div className="eyebrow">კოეფიციენტი</div>
              <div className="hx-total num">{fmtOdds(p.odds)}</div>
              <Probability value={p.probability} analyst={p.confidence != null} label={p.confidence != null ? "ჩვენი შეფასება" : "დაჯდომის ალბათობა"} />
              <div className="hx-actions">
                {p.status !== "PENDING" ? <Status s={p.status} /> : <span />}
                {p.articleSlug ? (
                  <Link className="slip-link" href={`/ganxilvebi/${p.articleSlug}`}>
                    განხილვა →
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }
  return (
    <section className="hero">
      <div className="wrap">
        <HeroHead label="დღის ბილეთი" date={formatDayLong(today)} />
        <p className="hero-sub">დღის ბილეთი მალე გამოქვეყნდება. მანამდე ნახე დღევანდელი პოზიციები.</p>
      </div>
    </section>
  );
}

function HeroLeg({ p }: { p: PositionView }) {
  return (
    <article className="hx-leg" data-status={p.status}>
      <div className="hx-leg-top">
        <span className="num">{formatTime(p.kickoff)}</span>
        {p.competition ? <span className="muted">{p.competition}</span> : null}
      </div>
      <div className="hx-crests">
        <Crest team={p.home} size={40} />
        <Crest team={p.away} size={40} />
      </div>
      <div className="hx-match">
        <span>{p.home.name}</span>
        <span>{p.away.name}</span>
      </div>
      <div className="hx-leg-pick">
        <span className="eyebrow">{p.market || "პროგნოზი"}</span>
        <b>{p.pick}</b>
      </div>
      <div className="hx-leg-odds num">{fmtOdds(p.odds)}</div>
      {p.status !== "PENDING" ? <Status s={p.status} /> : null}
    </article>
  );
}
