"use client";

import { useActionState } from "react";
import { login } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, {});
  return (
    <form action={action}>
      <div className="brand" style={{ fontSize: 22, marginBottom: 8 }}>
        <b>შენი</b>
        <span>პროგნოზი</span>
      </div>
      <div className="eyebrow">ადმინ პანელი</div>
      <label className="field">
        <span>პაროლი</span>
        <input className="input" type="password" name="password" required autoFocus autoComplete="current-password" />
      </label>
      <button className="btn accent" disabled={pending}>
        {pending ? "მოწმდება…" : "შესვლა"}
      </button>
      {state.error ? <span className="form-error">{state.error}</span> : null}
    </form>
  );
}
