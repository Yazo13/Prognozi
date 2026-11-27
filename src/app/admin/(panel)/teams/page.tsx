import Link from "next/link";
import { asc, sql } from "drizzle-orm";
import { AdminForm } from "@/components/admin/AdminForm";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { ImageField } from "@/components/admin/ImageField";
import { Crest } from "@/components/Crest";
import { db, schema } from "@/db";
import { deleteTeam, saveTeam } from "../../actions";

const { teams, positions } = schema;

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; error?: string }> }) {
  const { q, error } = await searchParams;
  const list = await db
    .select({
      id: teams.id,
      name: teams.name,
      shortName: teams.shortName,
      country: teams.country,
      logo: teams.logo,
      uses: sql<number>`(select count(*)::int from ${positions} where ${positions.homeTeamId} = ${teams.id} or ${positions.awayTeamId} = ${teams.id})`,
    })
    .from(teams)
    .where(q ? sql`${teams.name} ilike ${"%" + q + "%"}` : undefined)
    .orderBy(asc(teams.name));

  return (
    <>
      <div className="admin-head">
        <h1>გუნდები</h1>
        <form style={{ display: "flex", gap: 8 }}>
          <input className="input" name="q" defaultValue={q} placeholder="ძებნა…" style={{ width: 220 }} />
          <button className="btn ghost sm">ძებნა</button>
        </form>
      </div>

      <div className="panel">
        <h2>ახალი გუნდი</h2>
        <AdminForm action={saveTeam} submitLabel="დამატება" resetOnOk>
          <div className="grid-4">
            <label className="field span-2">
              <span>სახელი *</span>
              <input className="input" name="name" required maxLength={80} placeholder="მაგ.: დინამო თბილისი" />
            </label>
            <label className="field">
              <span>მოკლე სახელი</span>
              <input className="input" name="shortName" maxLength={12} placeholder="DIN" />
            </label>
            <label className="field">
              <span>ქვეყანა / ლიგა</span>
              <input className="input" name="country" maxLength={60} placeholder="საქართველო" />
            </label>
            <div className="span-all">
              <ImageField name="logo" label="ლოგო" hint="PNG/WEBP გამჭვირვალე ფონით, კვადრატული, ≤6MB" />
            </div>
          </div>
        </AdminForm>
      </div>

      {error === "used" ? (
        <p className="notice" style={{ marginTop: 20 }}>
          გუნდი გამოიყენება პოზიციებში და ვერ წაიშლება.
        </p>
      ) : null}

      <div className="table-wrap" style={{ marginTop: 20 }}>
        <table className="table">
          <thead>
            <tr>
              <th style={{ width: 56 }}>ლოგო</th>
              <th>სახელი</th>
              <th>მოკლე</th>
              <th>ქვეყანა</th>
              <th>პოზიციები</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {list.map((t) => (
              <tr key={t.id}>
                <td>
                  <Crest team={t} size={32} />
                </td>
                <td>
                  <b>{t.name}</b>
                </td>
                <td className="muted">{t.shortName}</td>
                <td className="muted">{t.country}</td>
                <td className="num">{t.uses}</td>
                <td>
                  <div className="actions">
                    <Link className="btn ghost sm" href={`/admin/teams/${t.id}`}>
                      რედაქტირება
                    </Link>
                    {t.uses === 0 ? (
                      <form action={deleteTeam}>
                        <input type="hidden" name="id" value={t.id} />
                        <ConfirmButton>წაშლა</ConfirmButton>
                      </form>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
            {list.length === 0 ? (
              <tr>
                <td colSpan={6} className="muted">
                  გუნდები ვერ მოიძებნა
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </>
  );
}
