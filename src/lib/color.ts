/** #RRGGBB ვალიდაცია */
export function isHexColor(v: unknown): v is string {
  return typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v);
}

/** შავი ან თეთრი ტექსტი აქცენტის ფონზე (WCAG ფარდობითი სიკაშკაშით) */
export function inkOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const L = 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  // კონტრასტი შავთან vs თეთრთან
  return (L + 0.05) / 0.05 > 1.05 / (L + 0.05) ? "#0A0A0B" : "#FFFFFF";
}
