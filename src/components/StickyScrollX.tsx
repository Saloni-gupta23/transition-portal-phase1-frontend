// components/StickyScrollX.tsx
import type { ReactNode } from "react";

export function StickyScrollX({ children }: { children: ReactNode }) {
  return <div className="min-h-0 flex-1 overflow-auto">{children}</div>;
}
