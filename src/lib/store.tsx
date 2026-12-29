// FraudGraph Intelligence — global app store (React context).
import { createContext, useContext, useMemo, useState, useCallback, ReactNode } from "react";
import type { Dataset, Entity, RiskLevel, AlertStatus } from "./types";
import { loadDataset, LoadResult } from "./data";

export interface Toast {
  id: number;
  text: string;
  kind: "info" | "success" | "warn" | "error";
}

interface AppState {
  loading: boolean;
  authed: boolean;
  result: LoadResult | null;
  dataset: Dataset | null;
  selectedId: string | null;
  selectedEntity: Entity | null;
  minRisk: number;
  setMinRisk: (n: number) => void;
  showLegit: boolean;
  setShowLegit: (b: boolean) => void;
  selectedCommunity: string | null;
  setSelectedCommunity: (s: string | null) => void;
  dark: boolean;
  toggleDark: () => void;
  setAuthed: (b: boolean) => void;
  selected: (id: string | null) => void;
  updateAlertStatus: (id: string, status: AlertStatus) => void;
  addCaseTimelineEvent: (caseId: string, text: string) => void;
  toasts: Toast[];
  toast: (text: string, kind?: Toast["kind"]) => void;
  dismissToast: (id: number) => void;
}

const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [result, setResult] = useState<LoadResult | null>(null);
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [minRisk, setMinRisk] = useState(0);
  const [showLegit, setShowLegit] = useState(true);
  const [selectedCommunity, setSelectedCommunity] = useState<string | null>(null);
  const [dark, setDark] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismissToast = useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const toast = useCallback(
    (text: string, kind: Toast["kind"] = "info") => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((t) => [...t, { id, text, kind }]);
      setTimeout(() => dismissToast(id), 3200);
    },
    [dismissToast]
  );

  // load dataset once
  if (dataset === null && loading) {
    loadDataset()
      .then((r) => {
        setDataset(r.dataset);
        setResult(r);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }

  const selectedEntity = useMemo(
    () => (dataset && selectedId ? dataset.entities.find((e) => e.id === selectedId) ?? null : null),
    [dataset, selectedId]
  );

  // Mutate alert status in local dataset state
  const updateAlertStatus = useCallback((id: string, status: AlertStatus) => {
    setDataset((ds) => {
      if (!ds) return ds;
      return {
        ...ds,
        alerts: ds.alerts.map((a) => (a.id === id ? { ...a, status } : a)),
      };
    });
  }, []);

  // Add a timeline event to a case
  const addCaseTimelineEvent = useCallback((caseId: string, text: string) => {
    setDataset((ds) => {
      if (!ds) return ds;
      return {
        ...ds,
        cases: ds.cases.map((c) =>
          c.id === caseId
            ? { ...c, timeline: [...c.timeline, { at: new Date().toISOString(), text }] }
            : c
        ),
      };
    });
  }, []);

  const value: AppState = {
    loading,
    authed,
    result,
    dataset,
    selectedId,
    selectedEntity,
    minRisk,
    setMinRisk,
    showLegit,
    setShowLegit,
    selectedCommunity,
    setSelectedCommunity,
    dark,
    toggleDark: () => setDark((d) => !d),
    setAuthed,
    selected: setSelectedId,
    updateAlertStatus,
    addCaseTimelineEvent,
    toasts,
    toast,
    dismissToast,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used within AppProvider");
  return v;
}

export type { AppState };
