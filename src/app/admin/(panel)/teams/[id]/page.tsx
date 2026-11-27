import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { AdminForm } from "@/components/admin/AdminForm";
import { ImageField } from "@/components/admin/ImageField";
import { db, schema } from "@/db";
import { saveTeam } from "../../../actions";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const t = Number.isInteger(id) ? await db.query.teams.findFirst({ where: eq(schema.teams.id, id) }) : null;
  if (!t) notFound();
  return (
    <>
      <div className="admin-head">
        <div>
          <Link href="/admin/teams" className="eyebrow">
            ← გუნდები
          </Link>
          <h1>{t.name}</h1>
        </div>
      </div>
      <div className="panel">
        <AdminForm action={saveTeam}>
          <input type="hidden" name="id" value={t.id} />
          <div className="grid-4">
            <label className="field span-2">
              <span>სახელი *</span>
              <input className="input" name="name" required maxLength={80} defaultValue={t.name} />
            </label>
            <label className="field">
              <span>მოკლე სახელი</span>
              <input className="input" name="shortName" maxLength={12} defaultValue={t.shortName ?? ""} />
            </label>
            <label className="field">
              <span>ქვეყანა / ლიგა</span>
              <input className="input" name="country" maxLength={60} defaultValue={t.country ?? ""} />
            </label>
            <div className="span-2">
              <ImageField name="logo" label="ლოგო (ახალი ფაილი ჩაანაცვლებს ძველს)" current={t.logo} />
            </div>
            {t.logo ? (
              <label className="check span-2" style={{ alignSelf: "end" }}>
                <input type="checkbox" name="removeLogo" /> ლოგოს წაშლა
              </label>
            ) : null}
          </div>
        </AdminForm>
      </div>
    </>
  );
}
