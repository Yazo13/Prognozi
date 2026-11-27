import { desc, gte } from "drizzle-orm";
import { AdminForm } from "@/components/admin/AdminForm";
import { ImageField } from "@/components/admin/ImageField";
import { db, schema } from "@/db";
import { formatDay, formatTime, dayKey } from "@/lib/time";
import { saveArticle } from "../../actions";

type Defaults = { id?: number; title?: string; slug?: string; excerpt?: string | null; body?: string; cover?: string | null; positionId?: number | null; published?: boolean };

export async function ArticleForm({ d = {} }: { d?: Defaults }) {
  // ბოლო 14 დღის და მომავალი პოზიციები მიბმისთვის
  const recent = await db.query.positions.findMany({
    where: gte(schema.positions.kickoff, new Date(Date.now() - 14 * 86_400_000)),
    with: { homeTeam: { columns: { name: true } }, awayTeam: { columns: { name: true } } },
    orderBy: [desc(schema.positions.kickoff)],
    limit: 200,
  });
  return (
    <AdminForm action={saveArticle} submitLabel={d.id ? "შენახვა" : "გამოქვეყნება"}>
      {d.id ? <input type="hidden" name="id" value={d.id} /> : null}
      <div className="grid-2">
        <label className="field span-all">
          <span>სათაური *</span>
          <input className="input" name="title" required maxLength={160} defaultValue={d.title} placeholder="ბარსელონა — ინტერი: ვინ აიღებს ინიციატივას?" />
        </label>
        <label className="field">
          <span>მიბმული პოზიცია (მატჩი)</span>
          <select className="select" name="positionId" defaultValue={d.positionId ?? ""}>
            <option value="">— არ არის —</option>
            {recent.map((p) => (
              <option key={p.id} value={p.id}>
                {formatDay(dayKey(p.kickoff))} {formatTime(p.kickoff)} · {p.homeTeam.name} — {p.awayTeam.name} · {p.pick} ({p.odds})
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>URL (slug)</span>
          <input className="input mono-input" name="slug" maxLength={90} defaultValue={d.slug} placeholder="ავტომატურად სათაურიდან" />
        </label>
        <div className="span-all">
          <ImageField name="cover" label="მთავარი ფოტო" current={d.cover} wide hint="ჰორიზონტალური, მინ. 1600px სიგანე, ≤6MB" />
        </div>
        <label className="field span-all">
          <span>მოკლე აღწერა (ლიდი)</span>
          <textarea className="textarea" name="excerpt" maxLength={300} rows={2} style={{ minHeight: 0 }} defaultValue={d.excerpt ?? ""} />
        </label>
        <label className="field span-all">
          <span>განხილვის ტექსტი *</span>
          <textarea className="textarea" name="body" required rows={18} defaultValue={d.body} />
          <small>აბზაცები — ცარიელი ხაზით. ქვესათაური — ხაზის დასაწყისში „## “. მუქი — **ტექსტი**.</small>
        </label>
        <label className="check span-all">
          <input type="checkbox" name="published" defaultChecked={d.published ?? true} /> გამოქვეყნებული
        </label>
      </div>
    </AdminForm>
  );
}
