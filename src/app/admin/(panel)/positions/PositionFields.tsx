import { asc } from "drizzle-orm";
import { db, schema } from "@/db";

export type PositionDefaults = {
  kickoff?: string;
  competition?: string | null;
  home?: string;
  away?: string;
  market?: string | null;
  pick?: string;
  odds?: string;
  confidence?: string | null;
  note?: string | null;
  featured?: boolean;
  published?: boolean;
};

const MARKETS = ["მატჩის შედეგი", "ორმაგი შანსი", "ტოტალი", "ორივე გაიტანს", "ფორა", "ზუსტი ანგარიში", "პირველი ტაიმი", "კუთხურები", "ბარათები"];

/** პოზიციის ფორმის ველები (ახალი და რედაქტირება) */
export async function PositionFields({ d = {} }: { d?: PositionDefaults }) {
  const teams = await db.select({ name: schema.teams.name }).from(schema.teams).orderBy(asc(schema.teams.name));
  const comps = await db
    .selectDistinct({ c: schema.positions.competition })
    .from(schema.positions)
    .orderBy(asc(schema.positions.competition))
    .limit(200);
  return (
    <>
      <datalist id="team-names">
        {teams.map((t) => (
          <option key={t.name} value={t.name} />
        ))}
      </datalist>
      <datalist id="competitions">
        {comps.map((c) => (c.c ? <option key={c.c} value={c.c} /> : null))}
      </datalist>
      <datalist id="markets">
        {MARKETS.map((m) => (
          <option key={m} value={m} />
        ))}
      </datalist>
      <div className="grid-4">
        <label className="field">
          <span>დაწყება (თბილისის დრო) *</span>
          <input className="input" type="datetime-local" name="kickoff" required defaultValue={d.kickoff} />
        </label>
        <label className="field">
          <span>ტურნირი</span>
          <input className="input" name="competition" list="competitions" maxLength={80} defaultValue={d.competition ?? ""} placeholder="ჩემპიონთა ლიგა" />
        </label>
        <label className="field">
          <span>მასპინძელი *</span>
          <input className="input" name="home" list="team-names" required autoComplete="off" defaultValue={d.home} placeholder="დაიწყე აკრეფა…" />
        </label>
        <label className="field">
          <span>სტუმარი *</span>
          <input className="input" name="away" list="team-names" required autoComplete="off" defaultValue={d.away} placeholder="დაიწყე აკრეფა…" />
        </label>
        <label className="field">
          <span>ბაზარი</span>
          <input className="input" name="market" list="markets" maxLength={60} defaultValue={d.market ?? ""} />
        </label>
        <label className="field">
          <span>პროგნოზი *</span>
          <input className="input" name="pick" required maxLength={120} defaultValue={d.pick} placeholder="ტოტალი 2.5 მეტი" />
        </label>
        <label className="field">
          <span>კოეფიციენტი *</span>
          <input className="input num" name="odds" required inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" defaultValue={d.odds} placeholder="1.85" />
        </label>
        <label className="field">
          <span>ჩვენი შეფასება, %</span>
          <input className="input num" name="confidence" inputMode="decimal" defaultValue={d.confidence ?? ""} placeholder="ცარიელი = 100/კოეფ." />
        </label>
        <label className="field span-all">
          <span>მოკლე შენიშვნა</span>
          <input className="input" name="note" maxLength={500} defaultValue={d.note ?? ""} />
        </label>
        <div className="span-all" style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
          <label className="check">
            <input type="checkbox" name="featured" defaultChecked={d.featured} /> დღის პოზიცია (ჰეროში)
          </label>
          <label className="check">
            <input type="checkbox" name="published" defaultChecked={d.published ?? true} /> გამოქვეყნებული
          </label>
        </div>
      </div>
    </>
  );
}
