import Link from "next/link";

export default function NotFound() {
  return (
    <section className="section" style={{ minHeight: "70vh" }}>
      <div className="wrap">
        <Link href="/" className="brand" style={{ marginBottom: 40 }}>
          <b>შენი</b>
          <span>პროგნოზი</span>
        </Link>
        <div className="eyebrow">404</div>
        <h1 className="h-display" style={{ fontSize: "clamp(40px,6vw,80px)" }}>გვერდი ვერ მოიძებნა</h1>
        <p className="hero-sub">შესაძლოა ბმული მოძველებულია.</p>
        <Link className="btn" href="/" style={{ marginTop: 24 }}>მთავარზე</Link>
      </div>
    </section>
  );
}
