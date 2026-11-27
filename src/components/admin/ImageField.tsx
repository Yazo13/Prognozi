"use client";

import { useState } from "react";

/** სურათის ატვირთვა გადახედვით */
export function ImageField({ name, label, current, wide = false, hint }: { name: string; label: string; current?: string | null; wide?: boolean; hint?: string }) {
  const [preview, setPreview] = useState<string | null>(current ?? null);
  return (
    <label className="field">
      <span>{label}</span>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        {preview ? <img src={preview} alt="" className={`thumb${wide ? " wide" : ""}`} /> : <span className={`thumb${wide ? " wide" : ""}`} />}
        <input
          className="input"
          type="file"
          name={name}
          accept="image/png,image/jpeg,image/webp,image/avif"
          onChange={(e) => {
            const f = e.target.files?.[0];
            setPreview(f ? URL.createObjectURL(f) : (current ?? null));
          }}
        />
      </div>
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}
