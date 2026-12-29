// FraudGraph Intelligence — StepGraph component.
// Visualises the fraud-detection pipeline as a connected step graph.
// Each node is a stage; states: pending | active | done | flagged.
import {
  Database, Network, Cpu, ScanSearch, ShieldAlert, GitBranch, CheckCircle2, Flag,
  type LucideIcon,
} from "lucide-react";

export interface StepNode {
  title: string;
  desc: string;
  icon: LucideIcon;
  state: "pending" | "active" | "done" | "flagged";
  badge?: string;
}

export function StepGraph({ steps }: { steps: StepNode[] }) {
  return (
    <div className="fg-stepgraph">
      {steps.map((step, i) => {
        const Ico = step.icon;
        return (
          <div className="fg-step-row" key={i}>
            <div className={`fg-step-node ${step.state}`}>
              <span className="fg-step-num">{i + 1}</span>
              <div className="fg-step-icon"><Ico size={18} /></div>
              <h4 className="fg-step-title">{step.title}</h4>
              <p className="fg-step-desc">{step.desc}</p>
              {step.badge && (
                <span
                  className="fg-step-badge"
                  style={{
                    color: step.state === "flagged" ? "var(--accent)" : step.state === "done" ? "var(--good)" : "var(--text-dim)",
                    background: step.state === "flagged" ? "var(--accent-soft)" : step.state === "done" ? "rgba(52,211,153,0.12)" : "var(--surface-2)",
                  }}
                >
                  {step.state === "done" ? <CheckCircle2 size={11} /> : step.state === "flagged" ? <Flag size={11} /> : null}
                  {step.badge}
                </span>
              )}
            </div>
            {i < steps.length - 1 && (
              <div className="fg-step-conn"><GitBranch size={16} /></div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// Pre-built pipeline steps for the fraud analysis flow.
export function buildPipeline(verdict?: { isFraudster: boolean; fraudScore: number }) {
  return [
    {
      title: "Data Ingestion",
      desc: "Transaction stream, entity records and graph edges captured in real time.",
      icon: Database,
      state: "done" as const,
      badge: "Live",
    },
    {
      title: "Entity Resolution",
      desc: "Accounts, devices, IPs and identities resolved into unified clusters.",
      icon: Network,
      state: "done" as const,
      badge: "Resolved",
    },
    {
      title: "Feature Extraction",
      desc: "Velocity, pass-through, geo-spread, sharing and cycle signals computed.",
      icon: Cpu,
      state: "done" as const,
      badge: "8 signals",
    },
    {
      title: "Risk Scoring",
      desc: "Weighted ensemble fuses signals into a 0–100 fraud score.",
      icon: ScanSearch,
      state: "done" as const,
      badge: `${verdict?.fraudScore ?? 0}/100`,
    },
    {
      title: "Classification",
      desc: verdict
        ? verdict.isFraudster
          ? "Entity classified as a fraudster based on movement patterns."
          : "Entity classified as legitimate — no fraudulent movement detected."
        : "Classifying entity movement against the model.",
      icon: ShieldAlert,
      state: verdict ? (verdict.isFraudster ? "flagged" : "done") : "active",
      badge: verdict ? (verdict.isFraudster ? "FRAUDster" : "Clean") : "Running",
    },
  ];
}
