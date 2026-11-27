import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { db, schema } from "@/db";
import { deleteArticle } from "../../../actions";
import { ArticleForm } from "../ArticleForm";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const a = Number.isInteger(id) ? await db.query.articles.findFirst({ where: eq(schema.articles.id, id) }) : null;
  if (!a) notFound();
  return (
    <>
      <div className="admin-head">
        <div>
          <Link href="/admin/articles" className="eyebrow">
            ← განხილვები
          </Link>
          <h1>რედაქტირება</h1>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Link className="btn ghost sm" href={`/ganxilvebi/${a.slug}`} target="_blank">
            ნახვა ↗
          </Link>
          <form action={deleteArticle}>
            <input type="hidden" name="id" value={a.id} />
            <ConfirmButton message="განხილვა და მისი კომენტარები წაიშლება. გავაგრძელო?">წაშლა</ConfirmButton>
          </form>
        </div>
      </div>
      <div className="panel">
        <ArticleForm d={a} />
      </div>
    </>
  );
}
