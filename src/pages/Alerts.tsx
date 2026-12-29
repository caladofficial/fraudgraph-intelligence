// FraudGraph Intelligence — Alerts page.
import { useMemo, useState } from "react";
import { useApp } from "../lib/store";
import { Card, SeverityDot, SeverityTag, StatusPill, Avatar, EmptyState, RiskTag } from "../components/ui";
import { Activity, Search, Filter, CheckCheck, XCircle, Flag, ChevronRight } from "lucide-react";
import type { Alert, AlertStatus } from "../lib/types";
import { relTime, fmtDate } from "../lib/format";

const STATUSES: (AlertStatus | "all")[] = ["all", "new", "investigating", "resolved", "dismissed"];

export function Alerts() {
  const { dataset, selected, toast, updateAlertStatus } = useApp();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<AlertStatus | "all">("all");

  const list = useMemo(() => {
    if (!dataset) return [];
    return [...dataset.alerts]
      .filter((a) => status === "all" || a.status === status)
      .filter((a) => a.title.toLowerCase().includes(q.toLowerCase()) || a.type.toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => b.score - a.score);
  }, [dataset, q, status]);

  if (!dataset) return <div className="fg-loading">Loading…</div>;

  const act = (a: Alert, s: AlertStatus, label: string, kind: "success" | "info") => {
    updateAlertStatus(a.id, s);
    toast(`${label}: "${a.title.slice(0, 30)}…"`, kind);
  };

  return (
    <div className="fg-page">
      <Card className="fg-filters-bar" icon={Filter} title="Alert triage queue">
        <div className="fg-filter-row">
          <div className="fg-search-wrap"><Search size={15} /><input className="fg-input" placeholder="Search alerts…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="fg-seg">
            {STATUSES.map((s) => (
              <button key={s} className={`fg-seg-btn ${status === s ? "active" : ""}`} onClick={() => setStatus(s)}>{s}</button>
            ))}
          </div>
        </div>
        <div className="fg-alert-summary">
          {(["critical", "high", "medium", "low"] as const).map((s) => (
            <span key={s} className="fg-sev-chip"><SeverityDot severity={s} />{dataset.alerts.filter((a) => a.severity === s).length} {s}</span>
          ))}
        </div>
      </Card>

      <div className="fg-alert-list">
        {list.length === 0 && <EmptyState icon={Activity} text="No alerts match your filters." />}
        {list.map((a) => {
          const ent = dataset.entities.find((e) => e.id === a.entityId);
          return (
            <Card key={a.id} interactive onClick={() => selected(a.entityId)} className="fg-alert-card">
              <div className="fg-alert-head">
                <div className="fg-alert-id">
                  <SeverityDot severity={a.severity} />
                  <h3>{a.title}</h3>
                </div>
                <div className="fg-alert-tags">
                  <SeverityTag severity={a.severity} />
                  <StatusPill status={a.status} />
                  <RiskTag score={a.score} />
                </div>
              </div>
              <p className="fg-alert-desc">{a.description}</p>
              <div className="fg-alert-signals">
                {a.signals.map((s) => <span key={s} className="fg-signal">{s}</span>)}
              </div>
              <div className="fg-alert-foot">
                <button className="fg-btn-sm" onClick={(e) => { e.stopPropagation(); selected(a.entityId); }}>
                  <ChevronRight size={14} /> Entity
                </button>
                <span className="fg-muted">{ent?.label} · {fmtDate(a.createdAt)} · {relTime(a.createdAt)}</span>
                <div className="fg-alert-actions" onClick={(e) => e.stopPropagation()}>
                  <button className="fg-action success" onClick={() => act(a, "resolved", "Resolved", "success")}><CheckCheck size={14} /> Resolve</button>
                  <button className="fg-action warn" onClick={() => act(a, "investigating", "Investigating", "info")}><Flag size={14} /> Investigate</button>
                  <button className="fg-action mut" onClick={() => act(a, "dismissed", "Dismissed", "info")}><XCircle size={14} /> Dismiss</button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
