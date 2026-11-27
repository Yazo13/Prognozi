import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { db, schema } from "@/db";
import { inkOn, isHexColor } from "./color";

export const getSettings = cache(async () => {
  await connection();
  const row = await db.query.settings.findFirst();
  if (row) return row;
  const [created] = await db.insert(schema.settings).values({ id: 1 }).onConflictDoNothing().returning();
  return created ?? (await db.query.settings.findFirst())!;
});

/** საიტის აქტიური აქცენტი: სპონსორის ფერი, თუ სპონსორი ჩართულია */
export function activeAccent(s: Awaited<ReturnType<typeof getSettings>>) {
  const accent = s.sponsorActive && isHexColor(s.sponsorAccent) ? s.sponsorAccent : isHexColor(s.accent) ? s.accent : "#2F6BFF";
  return { accent, ink: inkOn(accent) };
}
