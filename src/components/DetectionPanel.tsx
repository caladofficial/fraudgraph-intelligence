// FraudGraph Intelligence — DetectionPanel.
// The app's core feature: runs the fraud-detection engine on the selected
// entity's actual movement data and produces a verdict — is this person a
// fraudster or not — with explainable factor contributions and signals.
import { useMemo } from "react";
import { useApp } from "../lib/store";
import { analyzeEntity } from "../lib/detection";
import { Card, RiskMeter } from "./ui";
import {
  ShieldX, ShieldCheck, AlertTriangle, Activity, TrendingUp, Cpu,
  GitBranch, Users, Globe, Flag, Lightbulb, Layers,
} from "lucide-react";
import { RISK_COLOR } from "../lib/format";

// factor icon mapping
function factorIcon(name: string) {
  const m: Record<string, typeof ShieldCheck> = {
    "Pass-through Ratio": TrendingUp,
    "Velocity Anomaly": Activity,
    "Shared Devices": Cpu,
    "Shared IPs": Globe,
    "Counterparty Concentration": Users,
    "Circular Flow": GitBranch,
    "Geo Spread": Globe,
    "Flagged Transactions": Flag,
  };
  return m[name] ?? Lightbulb;
}

export function DetectionPanel() {
  const { dataset, selectedEntity } = useApp();

  const verdict = useMemo(() => {
    if (!dataset || !selectedEntity) return null;
    return analyzeEntity(selectedEntity, dataset);
  }, [dataset, selectedEntity]);

  if (!verdict) return null;

  const color = RISK_COLOR[verdict.riskLevel];

  return (
    <div className="fg-detect-panel">
      {/* Verdict banner */}
      <div className="fg-verdict-banner" style={{ borderColor: `${color}55`, background: `linear-gradient(135deg, ${color}18, transparent)` }}>
        <div className="fg-verdict-ico" style={{ background: color, color: "#fff" }}>
          {verdict.isFraudster ? <ShieldX size={26} /> : <ShieldCheck size={26} />}
        </div>
        <div className="fg-verdict-body">
          <div className="fg-verdict-label">
            {verdict.isFraudster ? "FRAUD DETECTED" : "CLEARED — NO FRAUD"}
          </div>
          <div className="fg-verdict-entity">{verdict.entityLabel}</div>
          <div className="fg-verdict-conf">
            {Math.round(verdict.confidence * 100)}% confidence · score {verdict.fraudScore}/100
          </div>
        </div>
        <div className="fg-verdict-score" style={{ color }}>
          <div className="fg-verdict-score-num">{verdict.fraudScore}</div>
          <div className="fg-verdict-score-lbl">fraud score</div>
        </div>
      </div>

      {/* Score meter */}
      <div className="fg-detect-meter">
        <div className="fg-detect-meter-labels">
          <span>0</span><span>Low</span><span>Medium</span><span>High</span><span>100</span>
        </div>
        <RiskMeter score={verdict.fraudScore} showValue={false} />
      </div>

      {/* Factor contributions */}
      <Card title="Factor analysis" icon={Layers} className="fg-detect-factors-card">
        <div className="fg-detect-factors">
          {verdict.factors.map((f) => {
            const Ico = factorIcon(f.name);
            const fc = f.contribution >= 10 ? RISK_COLOR.critical : f.contribution >= 5 ? RISK_COLOR.medium : RISK_COLOR.low;
            return (
              <div key={f.name} className="fg-detect-factor">
                <span className="fg-detect-factor-ico" style={{ color: fc, background: `${fc}15` }}>
                  <Ico size={15} />
                </span>
                <div className="fg-detect-factor-main">
                  <div className="fg-detect-factor-name">{f.name}</div>
                  <div className="fg-detect-factor-detail">{f.detail}</div>
                </div>
                <div className="fg-detect-factor-contrib" style={{ color: fc }}>
                  +{f.contribution}
                  <span className="fg-detect-factor-w">w{f.weight}</span>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Signals */}
      {verdict.signals.length > 0 && (
        <Card title="Red flags" icon={AlertTriangle} className="fg-detect-signals-card">
          <div className="fg-detect-signals">
            {verdict.signals.map((s, i) => (
              <div key={i} className="fg-detect-signal">
                <Flag size={13} style={{ color: RISK_COLOR.critical }} />
                <span>{s}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Recommendation */}
      <Card title="Recommendation" icon={Lightbulb} className="fg-detect-rec-card">
        <p className="fg-detect-rec">{verdict.recommendation}</p>
      </Card>

      {/* Movement features */}
      <Card title="Movement features" icon={Activity} className="fg-detect-features-card">
        <div className="fg-detect-features-grid">
          <div className="fg-detect-feat"><span>Volume</span><b>{verdict.features.totalVolume.toFixed(0)}</b></div>
          <div className="fg-detect-feat"><span>Transactions</span><b>{verdict.features.txnCount}</b></div>
          <div className="fg-detect-feat"><span>Flagged</span><b style={{ color: RISK_COLOR.critical }}>{verdict.features.flaggedCount}</b></div>
          <div className="fg-detect-feat"><span>Pass-through</span><b>{verdict.features.passThroughRatio.toFixed(2)}</b></div>
          <div className="fg-detect-feat"><span>Velocity</span><b>{Math.round(verdict.features.velocityScore)}</b></div>
          <div className="fg-detect-feat"><span>Counterparties</span><b>{verdict.features.counterparties}</b></div>
          <div className="fg-detect-feat"><span>Shared devices</span><b>{verdict.features.sharedDevices}</b></div>
          <div className="fg-detect-feat"><span>Shared IPs</span><b>{verdict.features.sharedIps}</b></div>
        </div>
      </Card>
    </div>
  );
}
