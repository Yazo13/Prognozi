"use client";

import { useOptimistic, useTransition } from "react";
import { react } from "@/app/actions/public";
import type { Reactions as R, Vote } from "@/lib/queries";

function apply(state: R, v: Vote): R {
  const next = { ...state };
  if (state.mine === 1) next.likes--;
  if (state.mine === -1) next.dislikes--;
  const mine: Vote = state.mine === v ? 0 : v;
  if (mine === 1) next.likes++;
  if (mine === -1) next.dislikes++;
  next.mine = mine;
  return next;
}

const Up = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
    <path d="M2 7h3v7H2zM5 7l3-5c1 0 2 .8 2 2v2h3.2c.9 0 1.5.8 1.3 1.6l-1.2 5c-.2.8-.8 1.4-1.6 1.4H5" strokeLinejoin="round" />
  </svg>
);
const Down = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden style={{ transform: "rotate(180deg)" }}>
    <path d="M2 7h3v7H2zM5 7l3-5c1 0 2 .8 2 2v2h3.2c.9 0 1.5.8 1.3 1.6l-1.2 5c-.2.8-.8 1.4-1.6 1.4H5" strokeLinejoin="round" />
  </svg>
);

export function Reactions({ target, id, initial }: { target: "position" | "ticket"; id: number; initial: R }) {
  const [state, setOptimistic] = useOptimistic(initial, apply);
  const [, start] = useTransition();
  const vote = (v: 1 | -1) =>
    start(async () => {
      setOptimistic(v);
      await react(target, id, v);
    });
  return (
    <div className="rx" role="group" aria-label="შეფასება">
      <button type="button" data-v="1" aria-pressed={state.mine === 1} onClick={() => vote(1)} aria-label="მომწონს">
        <Up /> <span className="num">{state.likes}</span>
      </button>
      <button type="button" data-v="-1" aria-pressed={state.mine === -1} onClick={() => vote(-1)} aria-label="არ მომწონს">
        <Down /> <span className="num">{state.dislikes}</span>
      </button>
    </div>
  );
}
