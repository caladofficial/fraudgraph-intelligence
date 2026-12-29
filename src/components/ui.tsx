// FraudGraph Intelligence — shared UI primitives.
import {
  User, Landmark, Wallet, ShoppingBag, Repeat, Phone, Mail,
  Smartphone, Globe, Building2, Shield, ShieldAlert, Info, type LucideIcon,
} from "lucide-react";
import type { EntityType, RiskLevel, Severity, AlertStatus, CaseStatus, Entity } from "../lib/types";
import { RISK_COLOR, SEVERITY_COLOR, ALERT_STATUS_LABEL, CASE_STATUS_LABEL, ENTITY_ICON, initials } from "../lib/format";

const ENTITY_ICONS: Record<EntityType, LucideIcon> = {
  person: User, bank: Landmark, wallet: Wallet, merchant: ShoppingBag,
  exchange: Repeat, phone: Phone, email: Mail, device: Smartphone,
  ip: Globe, company: Building2,
};

export function EntityIcon({ type, size = 16 }: { type: EntityType; size?: number }) {
  const Ico = ENTITY_ICONS[type] ?? Shield;
  return <Ico size={size} />;
}

export function EntityBadge({ entity, size = 14 }: { entity: Pick<Entity, "type" | "label">; size?: number }) {
  return (
    <span className="fg-badge">
      <EntityIcon type={entity.type} size={size} />
      <span>{entity.label}</span>
    </span>
  );
}

export function Avatar({ entity, size = 34 }: { entity: Pick<Entity, "type" | "label" | "riskLevel">; size?: number }) {
  const color = RISK_COLOR[entity.riskLevel];
  return (
    <span
      className="fg-avatar"
      style={{ width: size, height: size, fontSize: size * 0.36, background: `${color}22`, color, borderColor: `${color}55` }}
    >
      <EntityIcon type={entity.type} size={size * 0.42} />
    </span>
  );
}

export function RiskTag({ score }: { score: number }) {
  const level: RiskLevel = score >= 80 ? "critical" : score >= 60 ? "high" : score >= 35 ? "medium" : "low";
  return (
    <span className="fg-risktag" style={{ color: RISK_COLOR[level], borderColor: `${RISK_COLOR[level]}55`, background: `${RISK_COLOR[level]}15` }}>
      {level.toUpperCase()}
    </span>
  );
}

export function RiskMeter({ score, showValue = true }: { score: number; showValue?: boolean }) {
  const level: RiskLevel = score >= 80 ? "critical" : score >= 60 ? "high" : score >= 35 ? "medium" : "low";
  const color = RISK_COLOR[level];
  return (
    <div className="fg-meter">
      <div className="fg-meter-track">
        <div className="fg-meter-fill" style={{ width: `${score}%`, background: color }} />
      </div>
      {showValue && <span className="fg-meter-value" style={{ color }}>{Math.round(score)}</span>}
    </div>
  );
}

export function SeverityDot({ severity }: { severity: Severity }) {
  return (
    <span className="fg-sevdot" style={{ background: SEVERITY_COLOR[severity] }} title={severity} />
  );
}

export function SeverityTag({ severity }: { severity: Severity }) {
  return (
    <span className="fg-risktag" style={{ color: SEVERITY_COLOR[severity], borderColor: `${SEVERITY_COLOR[severity]}55`, background: `${SEVERITY_COLOR[severity]}15` }}>
      {severity.toUpperCase()}
    </span>
  );
}

export function StatusPill({ status }: { status: AlertStatus | CaseStatus }) {
  const map: Record<string, string> = {
    new: "#60a5fa", open: "#60a5fa",
    investigating: "#fbbf24",
    resolved: "#34d399", closed: "#34d399",
    dismissed: "#94a3b8",
  };
  const label = ALERT_STATUS_LABEL[status as AlertStatus] ?? CASE_STATUS_LABEL[status as CaseStatus] ?? status;
  const c = map[status] ?? "#94a3b8";
  return (
    <span className="fg-pill" style={{ color: c, borderColor: `${c}55`, background: `${c}15` }}>
      <span className="fg-pill-dot" style={{ background: c }} />
      {label}
    </span>
  );
}

export function Card({ children, className = "", interactive = false, onClick, title, icon }: {
  children: React.ReactNode; className?: string; interactive?: boolean; onClick?: () => void; title?: string; icon?: LucideIcon;
}) {
  const Ico = icon;
  return (
    <div className={`fg-card ${interactive ? "fg-card-interactive" : ""} ${className}`} onClick={onClick} role={interactive ? "button" : undefined}>
      {title && (
        <div className="fg-card-head">
          {Ico && <Ico size={16} className="fg-card-icon" />}
          <h3 className="fg-card-title">{title}</h3>
        </div>
      )}
      {children}
    </div>
  );
}

export function EmptyState({ icon: Ico = Info, text }: { icon?: LucideIcon; text: string }) {
  return (
    <div className="fg-empty">
      <Ico size={28} />
      <p>{text}</p>
    </div>
  );
}

export { initials };
