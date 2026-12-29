// FraudGraph Intelligence — entity detail panel (slide-over).
import { useApp } from "../lib/store";
import { Avatar, RiskMeter, RiskTag, SeverityDot, Card } from "./ui";
import { DetectionPanel } from "./DetectionPanel";
import { X, Link2, ArrowLeftRight, Calendar, ShieldCheck, GitBranch, Activity } from "lucide-react";
import { fmtDateTime, fmtMoney, fmtDate, RISK_COLOR, RELATION_LABEL } from "../lib/format";

export function EntityDetail() {
  const { dataset, selectedId, selectedEntity, selected } = useApp();
  if (!selectedEntity || !dataset) return null;

  const e = selectedEntity;
  const risk = dataset.risk.find((r) => r.entityId === e.id);
  const connOut = dataset.relations.filter((r) => r.source === e.id);
  const connIn = dataset.relations.filter((r) => r.target === e.id);
  const txns = dataset.transactions.filter((t) => t.from === e.id || t.to === e.id).slice(0, 8);
  const alerts = dataset.alerts.filter((a) => a.entityId === e.id);

  const entityById = (id: string) => dataset.entities.find((x) => x.id === id);

  return (
    <div className="fg-drawer-overlay" onClick={() => selected(null)}>
      <div className="fg-drawer" onClick={(ev) => ev.stopPropagation()}>
        <div className="fg-drawer-head">
          <div className="fg-drawer-id">
            <Avatar entity={e} size={48} />
            <div>
              <h2>{e.label}</h2>
              <div className="fg-drawer-meta">
                <RiskTag score={e.riskScore} />
                <span className="fg-chip">{e.type}</span>
                <span className="fg-chip">{e.status}</span>
                {e.country && <span className="fg-chip">{e.country}</span>}
              </div>
            </div>
          </div>
          <button className="fg-icon-btn" onClick={() => selected(null)}><X size={20} /></button>
        </div>

        <div className="fg-drawer-body">
          <div className="fg-drawer-section">
            <div className="fg-drawer-section-title"><ShieldCheck size={15} /> Risk score</div>
            <RiskMeter score={e.riskScore} />
            {risk && (
              <div className="fg-factors">
                {risk.factors.map((f) => (
                  <div key={f.name} className="fg-factor">
                    <span>{f.name}</span>
                    <span className={f.contribution >= 10 ? "pos" : "mut"}>+{f.contribution}</span>
                  </div>
                ))}
              </div>
            )}
            <p className="fg-muted">Assessed by {risk?.model ?? "Calibrated Ensemble v3"} on {fmtDate(risk?.createdAt ?? e.createdAt)}.</p>
          </div>

          <div className="fg-drawer-section">
            <div className="fg-drawer-section-title"><ShieldCheck size={15} /> Live fraud verdict</div>
            <DetectionPanel />
          </div>

          {alerts.length > 0 && (
            <div className="fg-drawer-section">
              <div className="fg-drawer-section-title"><Activity size={15} /> Associated alerts</div>
              <div className="fg-mini-list">
                {alerts.map((a) => (
                  <div key={a.id} className="fg-mini-row">
                    <SeverityDot severity={a.severity} />
                    <div className="fg-mini-main">
                      <span>{a.title}</span>
                      <span className="fg-muted">{a.type}</span>
                    </div>
                    <span className="fg-mini-score">{Math.round(a.score)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="fg-drawer-section">
            <div className="fg-drawer-section-title"><Link2 size={15} /> Connections ({connOut.length + connIn.length})</div>
            <div className="fg-conn-list">
              {connOut.map((r) => {
                const other = entityById(r.target);
                if (!other) return null;
                return (
                  <button key={r.id} className="fg-conn" onClick={() => selected(r.target)}>
                    <ArrowLeftRight size={13} className="fg-conn-ico" style={{ color: r.color ?? "#64748b" }} />
                    <span className="fg-conn-label">{other.label}</span>
                    <span className="fg-chip sm">{RELATION_LABEL[r.type]}</span>
                    {r.amount && <span className="fg-conn-amt">{fmtMoney(r.amount)}</span>}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="fg-drawer-section">
            <div className="fg-drawer-section-title"><GitBranch size={15} /> Recent transactions</div>
            <div className="fg-txn-list">
              {txns.length === 0 && <p className="fg-muted">No transactions on record.</p>}
              {txns.map((t) => {
                const other = entityById(t.from === e.id ? t.to : t.from);
                return (
                  <div key={t.id} className="fg-txn-row">
                    <div className="fg-txn-side">
                      <span>{t.from === e.id ? "→" : "←"} {other?.label ?? "—"}</span>
                      <span className="fg-muted">{t.channel} · {fmtDateTime(t.timestamp)}</span>
                    </div>
                    <div className="fg-txn-amt" style={{ color: t.flagged ? "#f43f5e" : "#e2e8f0" }}>
                      {fmtMoney(t.amount)}
                      {t.flagged && <span className="fg-flag-tag">FLAG</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="fg-drawer-section">
            <div className="fg-drawer-section-title"><Calendar size={15} /> Records</div>
            <div className="fg-records">
              <div><span className="fg-muted">Created</span><span>{fmtDate(e.createdAt)}</span></div>
              <div><span className="fg-muted">Owner</span><span>{e.owner ?? "—"}</span></div>
              <div><span className="fg-muted">Entity ID</span><span className="fg-mono">{e.id}</span></div>
            </div>
            {e.note && <p className="fg-note">{e.note}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
