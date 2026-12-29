// FraudGraph Intelligence — Cases page.
import { useMemo, useState } from "react";
import { useApp } from "../lib/store";
import { Card, SeverityTag, StatusPill, Avatar, EmptyState, RiskTag } from "../components/ui";
import { Briefcase, Search, X, ChevronRight, User, AlertTriangle, GitBranch, Clock } from "lucide-react";
import type { Case, CaseStatus } from "../lib/types";
import { fmtDate, fmtDateTime, relTime, fmtMoney } from "../lib/format";

export function Cases() {
  const { dataset, selected, toast, addCaseTimelineEvent } = useApp();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<CaseStatus | "all">("all");
  const [activeId, setActiveId] = useState<string | null>(null);

  const list = useMemo(() => {
    if (!dataset) return [];
    return [...dataset.cases]
      .filter((c) => status === "all" || c.status === status)
      .filter((c) => c.title.toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  }, [dataset, q, status]);

  if (!dataset) return <div className="fg-loading">Loading…</div>;

  const active: Case | undefined = dataset.cases.find((c) => c.id === activeId);

  return (
    <div className="fg-page">
      <Card className="fg-filters-bar" icon={Briefcase} title="Investigation cases">
        <div className="fg-filter-row">
          <div className="fg-search-wrap"><Search size={15} /><input className="fg-input" placeholder="Search cases…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="fg-seg">
            {(["all", "open", "investigating", "closed"] as const).map((s) => (
              <button key={s} className={`fg-seg-btn ${status === s ? "active" : ""}`} onClick={() => setStatus(s)}>{s}</button>
            ))}
          </div>
        </div>
      </Card>

      <div className="fg-cases-grid">
        <div className="fg-cases-list">
          {list.length === 0 && <EmptyState icon={Briefcase} text="No cases match your filters." />}
          {list.map((c) => {
            const ent = dataset.entities.find((e) => e.id === c.entityId);
            return (
              <button key={c.id} className={`fg-case-card fg-card-interactive ${activeId === c.id ? "active" : ""}`} onClick={() => setActiveId(c.id)}>
                <div className="fg-case-top">
                  <SeverityTag severity={c.severity} />
                  <StatusPill status={c.status} />
                  <span className="fg-chip sm">{c.priority.toUpperCase()}</span>
                </div>
                <h3>{c.title}</h3>
                <p className="fg-muted">{c.summary.slice(0, 90)}…</p>
                <div className="fg-case-foot">
                  <span className="fg-muted">{ent?.label ?? "—"} · {fmtDate(c.createdAt)}</span>
                  <ChevronRight size={15} />
                </div>
              </button>
            );
          })}
        </div>

        <div className="fg-cases-detail">
          {!active ? (
            <EmptyState icon={Briefcase} text="Select a case to view its investigation timeline." />
          ) : (
            <Card>
              <div className="fg-drawer-head">
                <div className="fg-drawer-id">
                  <Avatar entity={dataset.entities.find((e) => e.id === active.entityId) ?? { label: "—", type: "person", riskLevel: "low" }} size={44} />
                  <div>
                    <h2>{active.title}</h2>
                    <div className="fg-drawer-meta">
                      <SeverityTag severity={active.severity} />
                      <StatusPill status={active.status} />
                      <span className="fg-chip">{active.priority.toUpperCase()} priority</span>
                    </div>
                  </div>
                </div>
                <button className="fg-icon-btn" onClick={() => setActiveId(null)}><X size={18} /></button>
              </div>

              <div className="fg-drawer-body">
                <p className="fg-case-summary">{active.summary}</p>

                <div className="fg-case-facts">
                  <div><User size={13} /><span className="fg-muted">Created by</span><b>{active.createdBy}</b></div>
                  <div><Clock size={13} /><span className="fg-muted">Assigned to</span><b>{active.assignedTo ?? "Unassigned"}</b></div>
                  <div><AlertTriangle size={13} /><span className="fg-muted">Linked alert</span>
                    <button className="fg-link-inline" onClick={() => active.alertId && toast(`Alert ${active.alertId} — see Alerts page.`, "info")}>{active.alertId ?? "none"}</button>
                  </div>
                  <div><GitBranch size={13} /><span className="fg-muted">Entity</span>
                    <button className="fg-link-inline" onClick={() => active.entityId && selected(active.entityId)}>{dataset.entities.find((e) => e.id === active.entityId)?.label ?? "—"}</button>
                  </div>
                </div>

                <div className="fg-drawer-section">
                  <div className="fg-drawer-section-title"><GitBranch size={15} /> Investigation timeline</div>
                  <div className="fg-timeline">
                    {active.timeline.map((t, i) => (
                      <div key={i} className="fg-timeline-item">
                        <span className="fg-timeline-dot" />
                        <div className="fg-timeline-content">
                          <span>{t.text}</span>
                          <span className="fg-muted">{fmtDateTime(t.at)} · {relTime(t.at)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="fg-case-timeline-add">
                    <input
                      className="fg-input fg-input-sm"
                      placeholder="Write a timeline note…"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          const v = (e.target as HTMLInputElement).value.trim();
                          if (v && active.id) {
                            addCaseTimelineEvent(active.id, v);
                            toast("Timeline event appended.", "success");
                            (e.target as HTMLInputElement).value = "";
                          }
                        }
                      }}
                    />
                    <button
                      className="fg-btn-primary fg-btn-sm"
                      onClick={(e) => {
                        const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                        const v = input.value.trim();
                        if (v && active.id) {
                          addCaseTimelineEvent(active.id, v);
                          toast("Timeline event appended.", "success");
                          input.value = "";
                        }
                      }}
                    >
                      + Add
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
