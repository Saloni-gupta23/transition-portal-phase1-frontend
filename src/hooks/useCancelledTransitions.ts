// hooks/useCancelledTransitions.ts
import { useState, useEffect, useCallback } from "react";
import {
  transitionService,
  type ApiTransition,
} from "@/services/transitionService";

export function useCancelledTransitions() {
  const [transitions, setTransitions] = useState<ApiTransition[]>([]);
  const [loading, setLoading] = useState(true);
  const [activating, setActivating] = useState<number | null>(null);
  const [archiving, setArchiving] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await transitionService.getAll({
        status: "Cancelled",
        limit: "all",
      });
      setTransitions(res.data);
    } catch (e) {
      console.error("Failed to load cancelled transitions", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const activate = useCallback(
    async (id: number) => {
      setActivating(id);
      setError(null);
      try {
        await transitionService.changeStatus(id, "Yet to Start");
        await transitionService.setGanttRag(id, null);
        setTransitions((prev) => prev.filter((t) => t.id !== id));
      } catch (e) {
        // These are two separate writes. If the status change succeeded but the
        // RAG reset did not, the row is now half-updated — reload rather than
        // leaving the list showing stale state with no indication of failure.
        console.error("Failed to activate transition", e);
        setError(
          e instanceof Error ? e.message : "Failed to activate transition.",
        );
        await load();
      } finally {
        setActivating(null);
      }
    },
    [load],
  );

  const archive = useCallback(async (id: number) => {
    setArchiving(id);
    setError(null);
    try {
      await transitionService.archive(id);
      setTransitions((prev) => prev.filter((t) => t.id !== id));
    } catch (e) {
      console.error("Failed to archive transition", e);
      setError(
        e instanceof Error ? e.message : "Failed to archive transition.",
      );
    } finally {
      setArchiving(null);
    }
  }, []);

  return {
    transitions,
    loading,
    error,
    activating,
    archiving,
    reload: load,
    activate,
    archive,
  };
}
