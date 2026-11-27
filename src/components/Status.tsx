import type { PickStatus } from "@/db/schema";
import { STATUS_LABEL } from "@/lib/odds";

export function Status({ s }: { s: PickStatus }) {
  return (
    <span className="status" data-s={s}>
      {STATUS_LABEL[s]}
    </span>
  );
}
