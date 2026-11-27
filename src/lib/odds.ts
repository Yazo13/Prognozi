import type { PickStatus } from "@/db/schema";

/** კოეფიციენტიდან გამოთვლილი ალბათობა (%), ბუკმეკერის მარჟის გარეშე */
export function impliedProbability(odds: number): number {
  if (!Number.isFinite(odds) || odds < 1) return 0;
  return 100 / odds;
}

/**
 * პოზიციის დაჯდომის ალბათობა (%).
 * თუ ანალიტიკოსმა საკუთარი შეფასება მიუთითა — ის, თუ არა — კოეფიციენტიდან.
 */
export function positionProbability(p: { odds: number; confidence: number | null }): number {
  return p.confidence != null ? p.confidence : impliedProbability(p.odds);
}

/** „ღირებულება“: მოსალოდნელი მოგება 1 ლარზე. დადებითი = კოეფიციენტი ალბათობაზე მაღალია */
export function expectedValue(p: { odds: number; confidence: number | null }): number | null {
  if (p.confidence == null) return null;
  return (p.confidence / 100) * p.odds - 1;
}

export interface SlipLeg {
  odds: number;
  confidence: number | null;
  status: PickStatus;
}

/** ბილეთის ჯამური კოეფიციენტი. დაბრუნებული (VOID) პოზიცია ითვლება 1.00-ად */
export function ticketOdds(legs: SlipLeg[]): number {
  return legs.reduce((acc, l) => acc * (l.status === "VOID" ? 1 : l.odds), 1);
}

/** ბილეთის დაჯდომის ალბათობა (%): პოზიციების ალბათობების ნამრავლი */
export function ticketProbability(legs: SlipLeg[]): number {
  const active = legs.filter((l) => l.status !== "VOID");
  if (active.length === 0) return 0;
  return active.reduce((acc, l) => acc * (positionProbability(l) / 100), 1) * 100;
}

export function ticketStatus(legs: SlipLeg[]): PickStatus {
  if (legs.length === 0) return "PENDING";
  if (legs.some((l) => l.status === "LOST")) return "LOST";
  if (legs.some((l) => l.status === "PENDING")) return "PENDING";
  if (legs.every((l) => l.status === "VOID")) return "VOID";
  return "WON";
}

export function fmtOdds(n: number): string {
  return n.toFixed(2);
}

export function fmtPct(n: number): string {
  if (n > 0 && n < 1) return n.toFixed(1) + "%";
  return (n >= 10 ? Math.round(n).toString() : n.toFixed(1)) + "%";
}

export const STATUS_LABEL: Record<PickStatus, string> = {
  PENDING: "მიმდინარე",
  WON: "დაჯდა",
  LOST: "წაგებული",
  VOID: "დაბრუნდა",
};
