// FraudGraph Intelligence — small formatting + styling helpers
import type { RiskLevel, Severity, AlertStatus, CaseStatus, EntityType, RelationType } from "./types";

export function fmtMoney(n: number, currency = "USD"): string {
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (Math.abs(n) >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${n.toFixed(0)}`;
}

export function fmtNum(n: number): string {
  return n.toLocaleString("en-US");
}

export function fmtDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function fmtDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function relTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.round(diff / 60000);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return `${d}d ago`;
}

export function riskLevel(score: number): RiskLevel {
  if (score >= 80) return "critical";
  if (score >= 60) return "high";
  if (score >= 35) return "medium";
  return "low";
}

export const RISK_COLOR: Record<RiskLevel, string> = {
  low: "#34d399",
  medium: "#fbbf24",
  high: "#fb923c",
  critical: "#ff4d5e",
};

export const SEVERITY_COLOR: Record<Severity, string> = {
  critical: "#ff4d5e",
  high: "#fb923c",
  medium: "#fbbf24",
  low: "#34d399",
};

export const SEVERITY_ORDER: Record<Severity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export const ALERT_STATUS_LABEL: Record<AlertStatus, string> = {
  new: "New",
  investigating: "Investigating",
  resolved: "Resolved",
  dismissed: "Dismissed",
};

export const CASE_STATUS_LABEL: Record<CaseStatus, string> = {
  open: "Open",
  investigating: "Investigating",
  closed: "Closed",
};

export const ENTITY_ICON: Record<EntityType, string> = {
  person: "user",
  bank: "landmark",
  wallet: "wallet",
  merchant: "shopping-bag",
  exchange: "repeat",
  phone: "phone",
  email: "mail",
  device: "smartphone",
  ip: "globe",
  company: "building-2",
};

export const RELATION_LABEL: Record<RelationType, string> = {
  transaction: "transfer",
  owns: "owns",
  registered_to: "registered to",
  communicates: "communicates",
  same_device: "shared device",
  same_ip: "shared IP",
  beneficiary: "beneficiary",
  employment: "employment",
};

export function initials(label: string): string {
  return label
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}
