// components/projects/ClickCell.tsx
import { Link } from "@tanstack/react-router";

interface ClickCellProps {
  value?: string | number | null;
  projectId: string;
  className?: string;
  isViewer?: boolean;
}

export function ClickCell({
  value,
  projectId,
  className,
  isViewer,
}: ClickCellProps) {
  if (isViewer) {
    return (
      <td className={className}>
        <span>{value || "—"}</span>
      </td>
    );
  }
  return (
    <td className={className}>
      <Link
        to="/projects/$id/update"
        params={{ id: projectId }}
        className="block w-full h-full hover:text-brand transition-colors cursor-pointer"
        title="Click to update this transition"
      >
        {value || "—"}
      </Link>
    </td>
  );
}
