import Link from "next/link";
import { AdminForm } from "@/components/admin/AdminForm";
import { bulkPositions, savePosition } from "../../../actions";
import { dayKey, isDayKey } from "@/lib/time";
import { PositionFields } from "../PositionFields";

export default async function Page({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const { d } = await searchParams;
  const day = isDayKey(d) ? d : dayKey();
  return (
    <>
      <div className="admin-head">
        <div>
          <Link href={`/admin/positions?d=${day}`} className="eyebrow">
            ← პოზიციები
          </Link>
          <h1>ახალი პოზიცია</h1>
        </div>
      </div>

      <div className="panel">
        <h2>ერთი პოზიცია</h2>
        <AdminForm action={savePosition} submitLabel="დამატება და შემდეგი" resetOnOk>
          <PositionFields d={{ kickoff: `${day}T21:00` }} />
        </AdminForm>
      </div>

      <div className="panel">
        <h2>სწრაფი ჩატვირთვა (რამდენიმე ერთად)</h2>
        <p className="notice" style={{ marginTop: 0 }}>
          თითო ხაზზე ერთი პოზიცია: <code>დრო | ტურნირი | მასპინძელი - სტუმარი | პროგნოზი | კოეფ. | ბაზარი</code>. ბაზარი არასავალდებულოა.
          გუნდები უნდა არსებობდეს ბაზაში. # -ით დაწყებული ხაზი გამოტოვდება.
        </p>
        <AdminForm action={bulkPositions} submitLabel="ყველას ჩატვირთვა">
          <div className="grid-4">
            <label className="field">
              <span>დღე *</span>
              <input className="input" type="date" name="day" required defaultValue={day} />
            </label>
            <label className="field span-all">
              <span>ხაზები</span>
              <textarea
                className="textarea mono-input"
                name="lines"
                rows={8}
                placeholder={"19:00 | ეროვნული ლიგა | დინამო თბილისი - ტორპედო ქუთაისი | ორივე გაიტანს | 1.85\n22:00 | ჩემპიონთა ლიგა | ბარსელონა - ინტერი | ტოტალი 2.5 მეტი | 1.72 | ტოტალი"}
              />
            </label>
          </div>
        </AdminForm>
      </div>
    </>
  );
}
