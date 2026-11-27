"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const NAV = [
  { href: "/", label: "მთავარი" },
  { href: "/prognozebi", label: "პროგნოზები" },
  { href: "/biletebi", label: "ბილეთები" },
  { href: "/ganxilvebi", label: "განხილვები" },
];

export function SiteHeader({ sponsor }: { sponsor: { name: string; url: string | null; logo: string | null } | null }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <header className="site-header">
      <div className="wrap">
        <Link href="/" className="brand" aria-label="შენი პროგნოზი — მთავარი">
          <b>შენი</b>
          <span>პროგნოზი</span>
        </Link>
        <nav className="nav" data-open={open} aria-label="მთავარი ნავიგაცია">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined} onClick={() => setOpen(false)}>
              {n.label}
            </Link>
          ))}
        </nav>
        {sponsor ? (
          <a className="sponsor-slot" href={sponsor.url ?? undefined} target="_blank" rel="noopener sponsored">
            <span className="sponsor-label eyebrow">პარტნიორი</span>
            {sponsor.logo ? <img src={sponsor.logo} alt={sponsor.name} /> : <b>{sponsor.name}</b>}
          </a>
        ) : null}
        <button className="nav-toggle caps" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          მენიუ
        </button>
      </div>
    </header>
  );
}
