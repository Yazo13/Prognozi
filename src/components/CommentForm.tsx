"use client";

import { useActionState, useEffect, useRef } from "react";
import { addComment, type CommentState } from "@/app/actions/public";

export function CommentForm({ articleId }: { articleId: number }) {
  const [state, action, pending] = useActionState<CommentState, FormData>(addComment, { ok: false });
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.querySelector<HTMLTextAreaElement>("textarea")?.form?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} style={{ display: "grid", gap: 14, marginTop: 24 }}>
      <input type="hidden" name="articleId" value={articleId} />
      <div className="hp" aria-hidden>
        <label>
          ვებგვერდი <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <label className="field">
        <span>სახელი</span>
        <input className="input" name="author" required maxLength={40} autoComplete="nickname" />
      </label>
      <label className="field">
        <span>კომენტარი</span>
        <textarea className="textarea" name="body" required maxLength={1000} rows={4} />
      </label>
      <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
        <button className="btn" disabled={pending}>
          {pending ? "იგზავნება…" : "გაგზავნა"}
        </button>
        {state.error ? <span className="form-error">{state.error}</span> : null}
        {state.ok ? <span className="form-ok">კომენტარი დაემატა</span> : null}
      </div>
    </form>
  );
}
