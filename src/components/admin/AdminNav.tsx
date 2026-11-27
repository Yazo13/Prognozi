"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "მიმოხილვა" },
  { href: "/admin/positions", label: "პოზიციები" },
  { href: "/admin/tickets", label: "ბილეთები" },
  { href: "/admin/teams", label: "გუნდები" },
  { href: "/admin/articles", label: "განხილვები" },
  { href: "/admin/comments", label: "კომენტარები" },
  { href: "/admin/settings", label: "სპონსორი / თემა" },
];

export function AdminNav({ badges }: { badges: Record<string, number | undefined> }) {
  const path = usePathname();
  return (
    <nav className="admin-nav">
      {ITEMS.map((i) => {
        const active = i.href === "/admin" ? path === "/admin" : path.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} aria-current={active ? "page" : undefined}>
            <span>{i.label}</span>
            {badges[i.href] ? <span className="badge num">{badges[i.href]}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}
