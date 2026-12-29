// FraudGraph Intelligence — Risk & Detection page.
import { useMemo, useState } from "react";
import { useApp } from "../lib/store";
import { Card, RiskMeter, RiskTag, Avatar, EmptyState } from "../components/ui";
import { ShieldCheck, ShieldAlert, TrendingDown, Activity, Info } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell,
} from "recharts";
import { RISK_COLOR, fmtDate } from "../lib/format";
import type { RiskLevel } from "../lib/types";

export function Risk() {
  const { dataset, selected } = useApp();
  const [level, setLevel] = useState<RiskLevel | "all">("all");

  const entById = (id: string) => dataset?.entities.find((e) => e.id === id);

  const sorted = useMemo(() => {
    if (!dataset) return [];
    return dataset.risk
      .map((r) => ({ r, e: entById(r.entityId)! }))
      .filter((x) => x.e)
      .filter((x) => level === "all" || (x.r.score >= 80 ? "critical" : x.r.score >= 60 ? "high" : x.r.score >= 35 ? "medium" : "low") === level)
      .sort((a, b) => b.r.score - a.r.score);
  }, [dataset, level, entById]);

  if (!dataset) return <div className="fg-loading">Loading…</div>;

  const avg = (dataset.risk.reduce((s, r) => s + r.score, 0) / (dataset.risk.length || 1)).toFixed(1);

  const dist = (["critical", "high", "medium", "low"] as const).map((lvl) => ({
    name: lvl,
    count: dataset.risk.filter((r) => (r.score >= 80 ? "critical" : r.score >= 60 ? "high" : r.score >= 35 ? "medium" : "low") === lvl).length,
    color: RISK_COLOR[lvl],
  }));

  return (
    <div className="fg-page">
      <div className="fg-kpi-grid fg-kpi-3">
        <Card icon={ShieldAlert} title="Avg. risk score" className="fg-stat">
          <div className="fg-stat-value big">{avg}</div>
          <div className="fg-stat-sub">{dataset.risk.length} assessments</div>
        </Card>
        <Card icon={ShieldCheck} title="High / critical" className="fg-stat">
          <div className="fg-stat-value big" style={{ color: "#f43f5e" }}>{dist[0].count + dist[1].count}</div>
          <div className="fg-stat-sub">entities needing action</div>
        </Card>
        <Card icon={TrendingDown} title="Cleared (low risk)" className="fg-stat">
          <div className="fg-stat-value big" style={{ color: "#34d399" }}>{dist[3].count}</div>
          <div className="fg-stat-sub">below threshold</div>
        </Card>
      </div>

      <div className="fg-grid-2">
        <Card title="Risk score distribution" icon={Activity} className="fg-chart-card">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={dist} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 8, fontSize: 12 }} cursor={{ fill: "#1e293b55" }} />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>{dist.map((d) => <Cell key={d.name} fill={d.color} />)}</Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Detection pipeline" icon={ShieldCheck}>
          <ol className="fg-pipeline">
            <li><span className="fg-pipe-n">1</span><div><b>Entity resolution</b><p className="fg-muted">Map accounts, devices, IPs and identities into unified clusters.</p></div></li>
            <li><span className="fg-pipe-n">2</span><div><b>Graph features</b><p className="fg-muted">Centrality, shared identifiers, velocity, cycle membership.</p></div></li>
            <li><span className="fg-pipe-n">3</span><div><b>Risk scoring</b><p className="fg-muted">Calibrated ensemble fuses rules, ML and graph signals into 0–100.</p></div></li>
            <li><span className="fg-pipe-n">4</span><div><b>Alert & case</b><p className="fg-muted">High scores auto-open alerts and investigation cases.</p></div></li>
            <li><span className="fg-pipe-n">5</span><div><b>Feedback loop</b><p className="fg-muted">Analyst verdicts retrain the model to reduce false positives.</p></div></li>
          </ol>
        </Card>
      </div>

      <Card title="Risk assessments" icon={ShieldCheck}
        className="fg-risk-head">
        <div className="fg-seg fg-seg-level">
          {(["all", "critical", "high", "medium", "low"] as const).map((l) => (
            <button key={l} className={`fg-seg-btn ${level === l ? "active" : ""}`} onClick={() => setLevel(l)}>{l}</button>
          ))}
        </div>
      </Card>

      <div className="fg-risk-grid">
        {sorted.length === 0 && <EmptyState icon={ShieldCheck} text="No assessments at this risk level." />}
        {sorted.map(({ r, e }) => (
          <Card key={r.id} interactive onClick={() => selected(e.id)} className="fg-risk-card">
            <div className="fg-risk-card-top">
              <Avatar entity={e} size={38} />
              <div className="fg-list-main">
                <span className="fg-list-title">{e.label}</span>
                <span className="fg-muted">{e.type} · {fmtDate(r.createdAt)}</span>
              </div>
              <RiskTag score={r.score} />
            </div>
            <RiskMeter score={r.score} />
            <div className="fg-risk-factors">
              {r.factors.map((f) => (
                <div key={f.name} className="fg-factor">
                  <span>{f.name}</span>
                  <span className={f.contribution >= 10 ? "pos" : "mut"}>+{f.contribution}</span>
                </div>
              ))}
            </div>
            <div className="fg-risk-model"><Info size={12} /> {r.model}</div>
          </Card>
        ))}
      </div>
    </div>
  );
}
