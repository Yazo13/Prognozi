import type { TeamLite } from "@/lib/queries";

/** გუნდის ლოგო; თუ ლოგო არ არის — მონოგრამა */
export function Crest({ team, size = 28 }: { team: Pick<TeamLite, "name" | "logo" | "shortName">; size?: number }) {
  const style = { "--s": `${size}px` } as React.CSSProperties;
  if (team.logo) {
    return (
      <span className="crest" style={style}>
        <img src={team.logo} alt="" width={size} height={size} loading="lazy" decoding="async" />
      </span>
    );
  }
  const initials = (team.shortName || team.name).trim().slice(0, 2);
  return (
    <span className="crest mono caps" style={style} aria-hidden>
      {initials}
    </span>
  );
}
