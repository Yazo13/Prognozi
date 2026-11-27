"use client";

import { useMemo, useState } from "react";
import { fmtOdds, fmtPct, positionProbability } from "@/lib/odds";

export type BuilderPosition = {
  id: number;
  time: string;
  match: string;
  pick: string;
  odds: number;
  confidence: number | null;
};

/** პოზიციების მონიშვნა ბილეთისთვის; ჯამური კოეფიციენტი და ალბათობა ცოცხლად ითვლება */
export function TicketBuilder({ positions, initial = [] }: { positions: BuilderPosition[]; initial?: number[] }) {
  const [picked, setPicked] = useState<number[]>(initial);
  const byId = useMemo(() => new Map(positions.map((p) => [p.id, p])), [positions]);
  const legs = picked.map((id) => byId.get(id)).filter(Boolean) as BuilderPosition[];
  const total = legs.reduce((a, l) => a * l.odds, 1);
  const prob = legs.length ? legs.reduce((a, l) => a * (positionProbability(l) / 100), 1) * 100 : 0;

  const toggle = (id: number) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  if (!positions.length) return <p className="notice">ამ დღისთვის პოზიციები არ არის. ჯერ დაამატე პოზიციები.</p>;

  return (
    <>
      {picked.map((id) => (
        <input key={id} type="hidden" name="positionIds" value={id} />
      ))}
      <div className="pick-list">
        {positions.map((p) => {
          const on = picked.includes(p.id);
          return (
            <label key={p.id} className="pick-item" data-on={on}>
              <input type="checkbox" checked={on} onChange={() => toggle(p.id)} />
              <span className="num muted">{p.time}</span>
              <span>{p.match}</span>
              <span className="muted">{p.pick}</span>
              <b className="num" style={{ textAlign: "right" }}>
                {fmtOdds(p.odds)}
              </b>
            </label>
          );
        })}
      </div>
      <div className="summary-bar">
        <div>
          <div className="eyebrow">პოზიცია</div>
          <b className="num">{legs.length}</b>
        </div>
        <div>
          <div className="eyebrow">ჯამური კოეფ.</div>
          <b className="num" style={{ color: "var(--accent)" }}>
            {legs.length ? fmtOdds(total) : "—"}
          </b>
        </div>
        <div>
          <div className="eyebrow">ალბათობა</div>
          <b className="num">{legs.length ? fmtPct(prob) : "—"}</b>
        </div>
        <span className="muted" style={{ fontSize: 12 }}>
          თანმიმდევრობა = მონიშვნის რიგი
        </span>
      </div>
    </>
  );
}
