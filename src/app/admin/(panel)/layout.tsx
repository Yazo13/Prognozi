import type { Metadata } from "next";
import Link from "next/link";
import { count, eq } from "drizzle-orm";
import { AdminNav } from "@/components/admin/AdminNav";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { logout } from "../actions";

export const metadata: Metadata = { title: "ადმინი", robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const [[pending]] = await Promise.all([
    db.select({ n: count() }).from(schema.positions).where(eq(schema.positions.status, "PENDING")),
  ]);
  return (
    <div className="admin">
      <aside className="admin-side">
        <Link href="/admin" className="brand">
          <b>შენი</b>
          <span>პროგნოზი</span>
        </Link>
        <AdminNav badges={{ "/admin/positions": pending.n }} />
        <div className="foot">
          <Link href="/" target="_blank" className="muted">
            საიტის ნახვა ↗
          </Link>
          <form action={logout}>
            <button className="btn ghost sm" style={{ width: "100%" }}>
              გასვლა
            </button>
          </form>
        </div>
      </aside>
      <div className="admin-main">{children}</div>
    </div>
  );
}
