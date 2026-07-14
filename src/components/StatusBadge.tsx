import { statusLabel } from "@/lib/format";
import type { ProjectStatus } from "@/lib/types";

const styles: Record<ProjectStatus, string> = {
  active: "bg-mist text-moss",
  paused: "bg-wool-deep text-muted",
  finished: "bg-sage/15 text-sage-deep",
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
