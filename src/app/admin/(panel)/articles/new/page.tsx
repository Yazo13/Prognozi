import Link from "next/link";
import { ArticleForm } from "../ArticleForm";

export default function Page() {
  return (
    <>
      <div className="admin-head">
        <div>
          <Link href="/admin/articles" className="eyebrow">
            ← განხილვები
          </Link>
          <h1>ახალი განხილვა</h1>
        </div>
      </div>
      <div className="panel">
        <ArticleForm />
      </div>
    </>
  );
}
