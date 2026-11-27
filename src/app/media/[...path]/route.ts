import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { MIME_BY_EXT, UPLOAD_ROOT } from "@/lib/storage";

export async function GET(_req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const parts = (await ctx.params).path;
  if (!parts?.length || parts.some((p) => p === ".." || p.includes("/") || p.includes("\\") || p.startsWith("."))) {
    return new Response("Not found", { status: 404 });
  }
  const abs = path.resolve(/*turbopackIgnore: true*/ UPLOAD_ROOT, ...parts);
  if (!abs.startsWith(UPLOAD_ROOT + path.sep)) return new Response("Not found", { status: 404 });
  const ext = path.extname(abs).slice(1).toLowerCase();
  const mime = MIME_BY_EXT[ext];
  if (!mime) return new Response("Not found", { status: 404 });
  try {
    const s = await stat(abs);
    if (!s.isFile()) throw new Error();
    const data = await readFile(abs);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": mime,
        "Content-Length": String(s.size),
        // ფაილის სახელი UUID-ია, ამიტომ შინაარსი არასდროს იცვლება
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
