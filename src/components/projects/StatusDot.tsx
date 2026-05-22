import type { Project } from "@/data/mock";

export function StatusDot({ status }: { status: Project["overallStatus"] }) {
  const cls =
    status === "In Process"
      ? "bg-[#99c80f] border-[#8ab30d]"
      : status === "Cut Over"
        ? "bg-[#99c80f] border-[#8ab30d]"
        : status === "Hold"
          ? "bg-[#f3af12] border-[#e29f0c]"
          : "bg-white border-[#d6dbe1]";

  return (
    <span
      className={`inline-block h-5 w-5 rounded-full border shadow-[0_1px_3px_rgba(0,0,0,0.12)] ${cls}`}
      aria-label={status}
      title={status}
    />
  );
}
