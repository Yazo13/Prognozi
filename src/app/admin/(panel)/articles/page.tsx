import Link from "next/link";
import { desc, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { dayKey, formatDay } from "@/lib/time";

const { articles, comments } = schema;

export default async function Page() {
  const list = await db
    .select({
      id: articles.id,
      title: articles.title,
      slug: articles.slug,
      cover: articles.cover,
      published: articles.published,
      publishedAt: articles.publishedAt,
      views: articles.views,
      comments: sql<number>`(select count(*)::int from ${comments} where ${comments.articleId} = ${articles.id})`,
    })
    .from(articles)
    .orderBy(desc(articles.publishedAt))
    .limit(100);
  return (
    <>
      <div className="admin-head">
        <h1>განხილვები</h1>
        <Link className="btn accent" href="/admin/articles/new">
          + ახალი განხილვა
        </Link>
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th style={{ width: 96 }}>ფოტო</th>
              <th>სათაური</th>
              <th>თარიღი</th>
              <th>ნახვა</th>
              <th>კომ.</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {list.map((a) => (
              <tr key={a.id} style={a.published ? undefined : { opacity: 0.5 }}>
                <td>{a.cover ? <img src={a.cover} alt="" className="thumb wide" /> : <span className="thumb wide" style={{ display: "block" }} />}</td>
                <td>
                  <b>{a.title}</b>
                  <div className="muted mono-input" style={{ fontSize: 12 }}>
                    /{a.slug}
                    {a.published ? "" : " · დრაფტი"}
                  </div>
                </td>
                <td>{formatDay(dayKey(a.publishedAt))}</td>
                <td className="num">{a.views}</td>
                <td className="num">{a.comments}</td>
                <td>
                  <div className="actions">
                    <Link className="btn ghost sm" href={`/admin/articles/${a.id}`}>
                      რედაქტ.
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
            {list.length === 0 ? (
              <tr>
                <td colSpan={6} className="muted">
                  განხილვები ჯერ არ არის.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </>
  );
}
