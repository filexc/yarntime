import { statusLabel } from "@/lib/format";
import type { ProjectStatus } from "@/lib/types";

const styles: Record<ProjectStatus, string> = {
  active: "bg-field text-ink",
  paused: "bg-wool-deep text-muted",
  todo: "bg-blush/20 text-ink",
  finished: "bg-sage/20 text-sage-deep",
};

export function StatusBadge({ status }: { status: ProjectStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${styles[status]}`}
    >
      {statusLabel(status)}
    </span>
  );
}
