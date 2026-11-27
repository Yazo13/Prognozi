"use client";

import { useActionState, useEffect, useRef } from "react";
import type { FormState } from "@/app/admin/actions";

type Props = {
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  children: React.ReactNode;
  submitLabel?: string;
  resetOnOk?: boolean;
  extraActions?: React.ReactNode;
};

/** ადმინის ფორმა: აჩვენებს შეცდომას/წარმატებას, ბლოკავს ღილაკს გაგზავნისას */
export function AdminForm({ action, children, submitLabel = "შენახვა", resetOnOk = false, extraActions }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok && resetOnOk) {
      ref.current?.reset();
      ref.current?.querySelector<HTMLInputElement>("input:not([type=hidden])")?.focus();
    }
  }, [state, resetOnOk]);
  return (
    <form ref={ref} action={formAction}>
      {children}
      <div className="form-actions">
        <button className="btn accent" disabled={pending}>
          {pending ? "ინახება…" : submitLabel}
        </button>
        {extraActions}
        {state.error ? (
          <span className="form-error" role="alert" style={{ whiteSpace: "pre-line" }}>
            {state.error}
          </span>
        ) : null}
        {state.ok ? (
          <span className="form-ok" role="status">
            {state.ok}
          </span>
        ) : null}
      </div>
    </form>
  );
}
