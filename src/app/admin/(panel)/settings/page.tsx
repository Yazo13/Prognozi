import { AdminForm } from "@/components/admin/AdminForm";
import { ImageField } from "@/components/admin/ImageField";
import { getSettings } from "@/lib/settings";
import { saveSettings } from "../../actions";

export default async function Page() {
  const s = await getSettings();
  return (
    <>
      <div className="admin-head">
        <h1>სპონსორი / თემა</h1>
      </div>
      <p className="notice">
        საიტის ბაზა ყოველთვის შავია. აქცენტის ფერი (ღილაკები, ჯამური კოეფიციენტი, ალბათობის ზოლი, აქტიური მენიუ) იცვლება აქედან. სპონსორის
        ჩართვისას აქცენტი ავტომატურად გადადის სპონსორის ფერზე, ხოლო ლოგო ჩნდება ჰედერში. გამორთვისას ბრუნდება საბაზისო ლურჯი.
      </p>
      <div className="panel" style={{ marginTop: 20 }}>
        <AdminForm action={saveSettings}>
          <div className="grid-4">
            <label className="field span-2">
              <span>საიტის სახელი</span>
              <input className="input" name="siteName" required maxLength={60} defaultValue={s.siteName} />
            </label>
            <label className="field">
              <span>საბაზისო აქცენტი</span>
              <input className="input" type="color" name="accent" defaultValue={s.accent} />
            </label>
            <div />
            <h2 className="span-all" style={{ margin: "12px 0 0" }}>
              სპონსორი
            </h2>
            <label className="check span-all">
              <input type="checkbox" name="sponsorActive" defaultChecked={s.sponsorActive} /> სპონსორის რეჟიმი ჩართულია
            </label>
            <label className="field">
              <span>სპონსორის სახელი</span>
              <input className="input" name="sponsorName" maxLength={80} defaultValue={s.sponsorName ?? ""} />
            </label>
            <label className="field">
              <span>ბმული</span>
              <input className="input" name="sponsorUrl" type="url" maxLength={300} defaultValue={s.sponsorUrl ?? ""} placeholder="https://" />
            </label>
            <label className="field">
              <span>სპონსორის ფერი</span>
              <input className="input" type="color" name="sponsorAccent" defaultValue={s.sponsorAccent ?? "#FFC400"} />
            </label>
            <div />
            <div className="span-2">
              <ImageField name="sponsorLogo" label="სპონსორის ლოგო (ღია ფერის, გამჭვირვალე ფონზე)" current={s.sponsorLogo} />
            </div>
            {s.sponsorLogo ? (
              <label className="check span-2" style={{ alignSelf: "end" }}>
                <input type="checkbox" name="removeSponsorLogo" /> ლოგოს წაშლა
              </label>
            ) : null}
          </div>
        </AdminForm>
      </div>
    </>
  );
}
