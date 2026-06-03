// hooks/useOnHoldTransitions.ts
import { useState, useEffect, useCallback } from "react";
import {
  transitionService,
  type ApiTransition,
} from "@/services/transitionService";

export function useOnHoldTransitions() {
  const [transitions, setTransitions] = useState<ApiTransition[]>([]);
  const [loading, setLoading] = useState(true);
  const [activating, setActivating] = useState<number | null>(null);
  const [archiving, setArchiving] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const all = await transitionService.getAll({ status: "Hold" });
      setTransitions(all);
    } catch (e) {
      console.error("Failed to load on-hold transitions", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const activate = useCallback(async (id: number) => {
    setActivating(id);
    try {
      await transitionService.changeStatus(id, "Yet to Start");
      // Clear the gantt RAG so the dot resets to white (not yellow anymore)
      await transitionService.setGanttRag(id, null);
      setTransitions((prev) => prev.filter((t) => t.id !== id));
    } catch (e) {
      console.error("Failed to activate transition", e);
    } finally {
      setActivating(null);
    }
  }, []);

  const archive = useCallback(async (id: number) => {
    setArchiving(id);
    try {
      await transitionService.archive(id);
      setTransitions((prev) => prev.filter((t) => t.id !== id));
    } catch (e) {
      console.error("Failed to archive transition", e);
    } finally {
      setArchiving(null);
    }
  }, []);

  return {
    transitions,
    loading,
    activating,
    archiving,
    reload: load,
    activate,
    archive,
  };
}
