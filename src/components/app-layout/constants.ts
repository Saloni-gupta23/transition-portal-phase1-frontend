// components/app-layout/constants.ts

import {
  LayoutDashboard,
  Plus,
  Settings,
  Wrench,
  Monitor,
  Users,
} from "lucide-react";
import type { Role } from "@/lib/auth";
import type { SSCType } from "@/data/mock";

export interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles?: Role[];
  dividerBefore?: boolean;
}

export const NAV: NavItem[] = [
  { to: "/projects", label: "Dashboard", icon: LayoutDashboard },
  {
    to: "/projects/new",
    label: "Create Transition",
    icon: Plus,
    roles: [
      "TRANSITION_OWNER",
      "SSC_HEAD",
      "TSSC_LEAD",
      "ITSSC_LEAD",
      "CSSC_LEAD",
    ],
    dividerBefore: true,
  },
  { to: "/settings", label: "Settings", icon: Settings, dividerBefore: true },
];

export function getVisibleSSCOptions(role?: Role): SSCType[] {
  if (role === "TSSC_LEAD") return ["TSSC"];
  if (role === "CSSC_LEAD") return ["CSSC"];
  if (role === "ITSSC_LEAD") return ["ITSSC"];
  return ["TSSC", "CSSC", "ITSSC"];
}

export function getSSCIcon(option: SSCType): typeof Wrench {
  if (option === "TSSC") return Wrench;
  if (option === "ITSSC") return Monitor;
  return Users;
}
