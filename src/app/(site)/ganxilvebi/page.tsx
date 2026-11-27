import type { Metadata } from "next";
import Link from "next/link";
import { ArticleCard } from "@/components/ArticleCard";
import { listArticles } from "@/lib/queries";

export const metadata: Metadata = { title: "განხილვები" };
const PER = 12;

export default async function Page({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const page = Math.max(1, Number((await searchParams).p) || 1);
  const list = await listArticles(PER + 1, (page - 1) * PER);
  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <div className="eyebrow">მატჩების დეტალური ანალიზი</div>
          <h1 className="h-display">განხილვები</h1>
        </div>
      </div>
      <section className="section">
        <div className="wrap">
          {list.length ? (
            <div className="art-grid">
              {list.slice(0, PER).map((a) => (
                <ArticleCard key={a.id} a={a} />
              ))}
            </div>
          ) : (
            <p className="empty">განხილვები ჯერ არ არის.</p>
          )}
          <div className="pager">
            {page > 1 ? <Link className="btn ghost sm" href={`/ganxilvebi?p=${page - 1}`}>← ახალი</Link> : null}
            {list.length > PER ? <Link className="btn ghost sm" href={`/ganxilvebi?p=${page + 1}`}>ძველი →</Link> : null}
          </div>
        </div>
      </section>
    </>
  );
}
