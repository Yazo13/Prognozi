import { fmtPct } from "@/lib/odds";

export function Probability({ value, label = "ალბათობა", analyst = false }: { value: number; label?: string; analyst?: boolean }) {
  const w = Math.max(0, Math.min(100, value));
  return (
    <div className="prob" title={analyst ? "ანალიტიკოსის შეფასება" : "გამოთვლილია კოეფიციენტიდან (100 / კოეფ.)"}>
      <div className="prob-row">
        <span className="muted">{label}</span>
        <b className="num">{fmtPct(value)}</b>
      </div>
      <div className="prob-track" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(w)} aria-label={label}>
        <div className="prob-fill" style={{ width: `${w}%` }} />
      </div>
    </div>
  );
}
