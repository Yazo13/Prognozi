export function SiteFooter({ siteName }: { siteName: string }) {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <p>
          <b className="caps" style={{ color: "var(--text)" }}>{siteName}</b> — ყოველდღიური პროგნოზები და მატჩების ანალიზი.
          ალბათობები გამოთვლილია კოეფიციენტიდან ან ანალიტიკოსის შეფასებით და არ წარმოადგენს გარანტიას.
        </p>
        <p>18+ · თამაშე პასუხისმგებლობით. © {new Date().getFullYear()}</p>
      </div>
    </footer>
  );
}
