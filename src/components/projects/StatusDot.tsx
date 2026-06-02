// components/projects/StatusDot.tsx
import type { Project } from "@/data/mock";

interface StatusDotProps {
  status: Project["overallStatus"];
  plannedEnd?: string;
}

export function StatusDot({ status, plannedEnd }: StatusDotProps) {
  const getColor = () => {
    if (status === "Hold") return "bg-[#f3af12] border-[#e29f0c]";
    if (status === "Yet to Start") return "bg-white border-[#d6dbe1]";

    if (status === "In Process") {
      if (plannedEnd) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const end = new Date(plannedEnd.split("T")[0]);
        end.setHours(0, 0, 0, 0);
        if (today > end) return "bg-[#ef4444] border-[#dc2626]"; // delayed
      }
      return "bg-[#96be0d] border-[#7fa50b]"; // on track
    }

    if (status === "Cut Over") return "bg-[#96be0d] border-[#7fa50b]";

    return "bg-white border-[#d6dbe1]";
  };

  return (
    <span
      className={`inline-block h-5 w-5 rounded-full border shadow-[0_1px_3px_rgba(0,0,0,0.12)] ${getColor()}`}
      aria-label={status}
      title={status}
    />
  );
}
