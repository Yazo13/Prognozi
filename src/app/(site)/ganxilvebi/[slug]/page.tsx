import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { CommentForm } from "@/components/CommentForm";
import { Crest } from "@/components/Crest";
import { PositionRow } from "@/components/PositionRow";
import { bumpArticleViews, getArticle } from "@/lib/queries";
import { dayKey, formatDateTime, formatDayLong } from "@/lib/time";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await getArticle((await params).slug);
  if (!a) return {};
  return {
    title: a.title,
    description: a.excerpt ?? undefined,
    openGraph: { type: "article", title: a.title, description: a.excerpt ?? undefined, images: a.cover ? [a.cover] : undefined },
  };
}

/** ტექსტი: ცარიელი ხაზით გამოყოფილი აბზაცები, „## “ — ქვესათაური, **…** — მუქი. HTML არ ინტერპრეტირდება. */
function Body({ text }: { text: string }) {
  const inline = (line: string, key: string) =>
    line.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith("**") && part.endsWith("**") && part.length > 4 ? <strong key={`${key}-${i}`}>{part.slice(2, -2)}</strong> : part,
    );
  const out: React.ReactNode[] = [];
  let para: string[] = [];
  const flush = () => {
    if (!para.length) return;
    const k = `p${out.length}`;
    out.push(<p key={k}>{para.flatMap((l, j) => (j ? [<br key={`${k}b${j}`} />, ...inline(l, `${k}${j}`)] : inline(l, `${k}${j}`)))}</p>);
    para = [];
  };
  for (const raw of text.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trim();
    if (!line) flush();
    else if (line.startsWith("## ")) {
      flush();
      out.push(<h2 key={`h${out.length}`}>{line.slice(3)}</h2>);
    } else para.push(line);
  }
  flush();
  return <div className="prose">{out}</div>;
}

export default async function Page({ params }: Props) {
  const a = await getArticle((await params).slug);
  if (!a) notFound();
  after(() => bumpArticleViews(a.id));
  const p = a.position;

  return (
    <>
      <article className="section" style={{ borderBottom: 0 }}>
        <div className="wrap">
          <div className="article">
            <div className="eyebrow" style={{ marginBottom: 14 }}>
              განხილვა · {formatDayLong(dayKey(a.publishedAt))}
            </div>
            <h1 className="h-display">{a.title}</h1>
            {p ? (
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 20, color: "var(--text-2)", flexWrap: "wrap" }}>
                <Crest team={p.home} size={26} />
                <b style={{ color: "var(--text)" }}>{p.home.name}</b>
                <span className="muted">—</span>
                <b style={{ color: "var(--text)" }}>{p.away.name}</b>
                <Crest team={p.away} size={26} />
                <span className="muted">· {formatDateTime(p.kickoff)}{p.competition ? ` · ${p.competition}` : ""}</span>
              </div>
            ) : null}
            {a.cover ? (
              <div className="article-hero">
                <img src={a.cover} alt="" />
              </div>
            ) : (
              <div style={{ height: 28 }} />
            )}
            {a.excerpt ? <p style={{ fontSize: 20, lineHeight: 1.5, color: "var(--text)", margin: "0 0 28px" }}>{a.excerpt}</p> : null}
            <Body text={a.body} />
            {p ? (
              <div className="verdict">
                <span className="eyebrow">ჩვენი პოზიცია</span>
                <div className="pos-list" style={{ borderTop: 0 }}>
                  <PositionRow p={p} />
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </article>
      <section className="section" style={{ borderTop: "1px solid var(--line)" }}>
        <div className="wrap">
          <div className="comments" id="comments">
            <h2 className="h-section">კომენტარები · {a.comments.length}</h2>
            <div style={{ marginTop: 12 }}>
              {a.comments.map((c) => (
                <div className="comment" key={c.id}>
                  <div className="comment-head">
                    <b>{c.author}</b>
                    <span className="muted" style={{ fontSize: 12 }}>{formatDateTime(c.createdAt)}</span>
                  </div>
                  <p>{c.body}</p>
                </div>
              ))}
              {a.comments.length === 0 ? <p className="muted">ჯერ კომენტარი არ არის — იყავი პირველი.</p> : null}
            </div>
            <CommentForm articleId={a.id} />
          </div>
        </div>
      </section>
    </>
  );
}
