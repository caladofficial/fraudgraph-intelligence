// FraudGraph Intelligence — Detection page.
// The hero feature: runs the fraud-detection engine across all entities,
// ranks them by fraud score, and lets the analyst inspect any entity's
// movement verdict with explainable factors. Includes the scatter-connection
// graph and the step-by-step detection pipeline.
import { useMemo, useState } from "react";
import { useApp } from "../lib/store";
import { analyzeAll } from "../lib/detection";
import { Card, Avatar, RiskTag, EmptyState } from "../components/ui";
import { DetectionPanel } from "../components/DetectionPanel";
import { ScatterGraph } from "../components/ScatterGraph";
import { StepGraph, buildPipeline } from "../components/StepGraph";
import {
  ShieldX, ShieldCheck, AlertTriangle, Search, TrendingUp, Cpu,
  Layers, ChevronRight, Flag, Lightbulb,
} from "lucide-react";
import { RISK_COLOR, fmtMoney } from "../lib/format";
import type { Verdict } from "../lib/detection";

export function Detection() {
  const { dataset, selectedId, selected } = useApp();
  const [q, setQ] = useState("");
  const [onlyFraud, setOnlyFraud] = useState(false);

  const verdicts = useMemo(() => {
    if (!dataset) return [] as Verdict[];
    return analyzeAll(dataset);
  }, [dataset]);

  const sorted = useMemo(() => {
    return verdicts
      .filter((v) => !onlyFraud || v.isFraudster)
      .filter((v) => v.entityLabel.toLowerCase().includes(q.toLowerCase()));
  }, [verdicts, q, onlyFraud]);

  if (!dataset) return <div className="fg-loading">Loading…</div>;

  const fraudCount = verdicts.filter((v) => v.isFraudster).length;
  const avgScore = Math.round(verdicts.reduce((s, v) => s + v.fraudScore, 0) / (verdicts.length || 1));
  const totalVol = verdicts.reduce((s, v) => s + v.features.totalVolume, 0);
  const fraudVol = verdicts.filter((v) => v.isFraudster).reduce((s, v) => s + v.features.totalVolume, 0);

  // pipeline steps use the currently selected entity's verdict, or the top fraudster
  const focus = selectedId ? verdicts.find((v) => v.entityId === selectedId) : verdicts[0];
  const pipeline = buildPipeline(focus);

  return (
    <div className="fg-page">
      {/* KPIs */}
      <div className="fg-kpi-grid fg-kpi-4">
        <Card icon={ShieldX} title="Confirmed fraudsters" className="fg-stat">
          <div className="fg-stat-value big" style={{ color: RISK_COLOR.critical }}>{fraudCount}</div>
          <div className="fg-stat-sub">of {verdicts.length} entities analyzed</div>
        </Card>
        <Card icon={TrendingUp} title="Average fraud score" className="fg-stat">
          <div className="fg-stat-value big">{avgScore}</div>
          <div className="fg-stat-sub">across all entities</div>
        </Card>
        <Card icon={Layers} title="Fraud volume" className="fg-stat">
          <div className="fg-stat-value big" style={{ color: RISK_COLOR.critical }}>{fmtMoney(fraudVol)}</div>
          <div className="fg-stat-sub">of {fmtMoney(totalVol)} total</div>
        </Card>
        <Card icon={Cpu} title="Model confidence" className="fg-stat">
          <div className="fg-stat-value big">{Math.round((focus?.confidence ?? 0.5) * 100)}%</div>
          <div className="fg-stat-sub">ensemble calibration</div>
        </Card>
      </div>

      {/* Detection pipeline (step graph) */}
      <Card title="Detection pipeline" icon={ShieldCheck} className="fg-chart-card">
        <StepGraph steps={pipeline} />
      </Card>

      {/* Scatter-connection graph */}
      <Card title="Scatter-connection map" icon={Layers} className="fg-chart-card fg-scatter-card">
        <ScatterGraph />
      </Card>

      <div className="fg-grid-2 fg-detection-layout">
        {/* Verdict list */}
        <Card title="Entity verdicts" icon={AlertTriangle} className="fg-detect-list-card">
          <div className="fg-filter-row" style={{ marginBottom: 12 }}>
            <div className="fg-search-wrap"><Search size={15} /><input className="fg-input" placeholder="Search entities…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <label className="fg-check">
              <input type="checkbox" checked={onlyFraud} onChange={(e) => setOnlyFraud(e.target.checked)} />
              <span>Fraudsters only</span>
            </label>
          </div>
          <div className="fg-detect-list">
            {sorted.length === 0 && <EmptyState icon={ShieldCheck} text="No entities match." />}
            {sorted.slice(0, 40).map((v) => (
              <button
                key={v.entityId}
                className={`fg-detect-row ${selectedId === v.entityId ? "active" : ""}`}
                onClick={() => selected(v.entityId)}
              >
                <Avatar
                  entity={{ label: v.entityLabel, type: "person", riskLevel: v.riskLevel }}
                  size={34}
                />
                <div className="fg-list-main">
                  <span className="fg-list-title">{v.entityLabel}</span>
                  <span className="fg-muted">
                    {v.isFraudster ? "Fraudster" : "Legitimate"} · {v.factors.filter((f) => f.contribution >= 10).length} strong signals
                  </span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
                  <RiskTag score={v.fraudScore} />
                  <span className="fg-muted" style={{ fontSize: 11 }}>{Math.round(v.confidence * 100)}% conf</span>
                </div>
                <ChevronRight size={15} className="fg-detect-chev" />
              </button>
            ))}
          </div>
        </Card>

        {/* Live verdict panel */}
        <div className="fg-detect-result">
          {focus ? <DetectionPanel key={focus.entityId} /> : (
            <EmptyState icon={ShieldX} text="Select an entity to run the detection engine." />
          )}
        </div>
      </div>
    </div>
  );
}
