import Link from "next/link";
import { desc } from "drizzle-orm";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { db, schema } from "@/db";
import { formatDateTime } from "@/lib/time";
import { deleteComment, toggleCommentHidden } from "../../actions";

export default async function Page() {
  const list = await db.query.comments.findMany({
    orderBy: [desc(schema.comments.createdAt)],
    limit: 150,
    with: { article: { columns: { title: true, slug: true } } },
  });
  return (
    <>
      <div className="admin-head">
        <h1>კომენტარები</h1>
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>ავტორი</th>
              <th>კომენტარი</th>
              <th>განხილვა</th>
              <th>დრო</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.id} style={c.hidden ? { opacity: 0.45 } : undefined}>
                <td>
                  <b>{c.author}</b>
                  <div className="muted mono-input" style={{ fontSize: 11 }} title="სტუმრის ID">
                    {c.visitorId.slice(0, 8)}
                  </div>
                </td>
                <td style={{ maxWidth: 420, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{c.body}</td>
                <td>
                  <Link href={`/ganxilvebi/${c.article.slug}#comments`} target="_blank" className="muted">
                    {c.article.title}
                  </Link>
                </td>
                <td className="muted" style={{ whiteSpace: "nowrap" }}>
                  {formatDateTime(c.createdAt)}
                </td>
                <td>
                  <div className="actions">
                    <form action={toggleCommentHidden}>
                      <input type="hidden" name="id" value={c.id} />
                      <button className="btn ghost sm">{c.hidden ? "გამოჩენა" : "დამალვა"}</button>
                    </form>
                    <form action={deleteComment}>
                      <input type="hidden" name="id" value={c.id} />
                      <ConfirmButton>წაშლა</ConfirmButton>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {list.length === 0 ? (
              <tr>
                <td colSpan={5} className="muted">
                  კომენტარები ჯერ არ არის.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </>
  );
}
