import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";

export const UPLOAD_ROOT = path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR ?? "./uploads");
const MAX_BYTES = 6 * 1024 * 1024;

type Kind = { ext: string; mime: string };

/** ფაილის ტიპი რეალური ბაიტებით (არა სახელით ან ბრაუზერის mime-ით) */
function sniff(b: Uint8Array): Kind | null {
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { ext: "png", mime: "image/png" };
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50)
    return { ext: "webp", mime: "image/webp" };
  if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70 && b[8] === 0x61 && b[9] === 0x76 && b[10] === 0x69 && b[11] === 0x66)
    return { ext: "avif", mime: "image/avif" };
  return null;
}

export const MIME_BY_EXT: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  avif: "image/avif",
};

export class UploadError extends Error {}

/**
 * ინახავს ატვირთულ სურათს და აბრუნებს საჯარო ბილიკს (/media/...).
 * ცარიელი ველისთვის აბრუნებს null-ს.
 */
export async function saveImage(file: FormDataEntryValue | null, folder: "teams" | "articles" | "sponsor"): Promise<string | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  if (file.size > MAX_BYTES) throw new UploadError("ფაილი 6 MB-ზე დიდია");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniff(bytes);
  if (!kind) throw new UploadError("დაშვებულია მხოლოდ PNG, JPG, WEBP ან AVIF");
  const dir = path.join(/*turbopackIgnore: true*/ UPLOAD_ROOT, folder);
  await mkdir(dir, { recursive: true });
  const name = `${randomUUID()}.${kind.ext}`;
  await writeFile(path.join(/*turbopackIgnore: true*/ dir, name), bytes);
  return `/media/${folder}/${name}`;
}

/** ძველი ფაილის წაშლა (შეცდომას არ აგდებს) */
export async function removeImage(publicPath: string | null | undefined): Promise<void> {
  if (!publicPath?.startsWith("/media/")) return;
  const abs = path.resolve(/*turbopackIgnore: true*/ UPLOAD_ROOT, publicPath.slice("/media/".length));
  if (!abs.startsWith(UPLOAD_ROOT + path.sep)) return;
  await unlink(abs).catch(() => {});
}
