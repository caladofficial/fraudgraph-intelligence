// FraudGraph Intelligence — core domain types
export type EntityType =
  | "person"
  | "bank"
  | "wallet"
  | "merchant"
  | "exchange"
  | "phone"
  | "email"
  | "device"
  | "ip"
  | "company";

export type RiskLevel = "low" | "medium" | "high" | "critical";

export type EntityStatus = "active" | "flagged" | "frozen" | "cleared";

export interface Entity {
  id: string;
  label: string;
  type: EntityType;
  riskScore: number; // 0-100
  riskLevel: RiskLevel;
  status: EntityStatus;
  country?: string;
  owner?: string;
  createdAt: string;
  note?: string;
}

export type RelationType =
  | "transaction"
  | "owns"
  | "registered_to"
  | "communicates"
  | "same_device"
  | "same_ip"
  | "beneficiary"
  | "employment";

export interface Relation {
  id: string;
  source: string;
  target: string;
  type: RelationType;
  weight: number;
  amount?: number;
  count?: number;
  label?: string;
}

export interface Transaction {
  id: string;
  from: string;
  to: string;
  amount: number;
  currency: string;
  timestamp: string;
  flagged: boolean;
  channel: string;
}

export type Severity = "critical" | "high" | "medium" | "low";
export type AlertStatus = "new" | "investigating" | "resolved" | "dismissed";

export interface Alert {
  id: string;
  title: string;
  severity: Severity;
  status: AlertStatus;
  score: number; // 0-100
  type: string;
  entityId: string;
  transactionId?: string;
  description: string;
  createdAt: string;
  assignedTo?: string;
  signals: string[];
}

export type CaseStatus = "open" | "investigating" | "closed";
export type CasePriority = "p1" | "p2" | "p3";

export interface CaseEvent {
  at: string;
  text: string;
}

export interface Case {
  id: string;
  title: string;
  status: CaseStatus;
  severity: Severity;
  priority: CasePriority;
  createdAt: string;
  createdBy: string;
  alertId?: string;
  entityId?: string;
  assignedTo?: string;
  summary: string;
  timeline: CaseEvent[];
}

export interface RiskFactor {
  name: string;
  contribution: number; // signed contribution to score
}

export interface RiskAssessment {
  id: string;
  entityId: string;
  score: number;
  model: string;
  status: AlertStatus | "completed";
  createdAt: string;
  factors: RiskFactor[];
}

export interface ModelMetric {
  name: string;
  rocAuc: number;
  precision: number;
  recall: number;
  f1: number;
}

export interface Dataset {
  entities: Entity[];
  relations: Relation[];
  transactions: Transaction[];
  alerts: Alert[];
  cases: Case[];
  risk: RiskAssessment[];
  models: ModelMetric[];
  generatedAt: string;
}
