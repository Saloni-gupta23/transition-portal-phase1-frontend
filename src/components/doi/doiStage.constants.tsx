//components/doi/doiStage.constants.tsx

import { TrendingUp, BarChart3, Users, Zap, Target } from "lucide-react";

export const STAGE_ICONS: Record<string, React.ElementType> = {
  "strategic-planning": TrendingUp,
  budget: BarChart3,
  "operative-planning": Users,
  execution: Zap,
  monitoring: Target,
};
