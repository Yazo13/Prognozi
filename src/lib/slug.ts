const MAP: Record<string, string> = {
  ა: "a", ბ: "b", გ: "g", დ: "d", ე: "e", ვ: "v", ზ: "z", თ: "t", ი: "i", კ: "k", ლ: "l", მ: "m",
  ნ: "n", ო: "o", პ: "p", ჟ: "zh", რ: "r", ს: "s", ტ: "t", უ: "u", ფ: "p", ქ: "k", ღ: "gh", ყ: "q",
  შ: "sh", ჩ: "ch", ც: "ts", ძ: "dz", წ: "ts", ჭ: "ch", ხ: "kh", ჯ: "j", ჰ: "h",
};

/** ქართული სათაური → ლათინური URL slug (ეროვნული ტრანსლიტერაციით) */
export function slugify(input: string): string {
  const out = input
    .toLowerCase()
    .split("")
    .map((ch) => {
      const code = ch.codePointAt(0)!;
      // მთავრული → მხედრული
      if (code >= 0x1c90 && code <= 0x1cbf) ch = String.fromCodePoint(code - 0x1c90 + 0x10d0);
      return MAP[ch] ?? ch;
    })
    .join("")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
  return out || "ganxilva";
}
