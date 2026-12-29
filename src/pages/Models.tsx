// FraudGraph Intelligence — ML Models page.
// All elements interactive: click a model card or table row to focus it
// across the benchmark chart, radar, and detail table.
import { useState } from "react";
import { useApp } from "../lib/store";
import { Card, EmptyState } from "../components/ui";
import { Cpu, LineChart, Activity, Gauge, Star, CheckCircle2, TrendingUp } from "lucide-react";
import {
  RadarChart, PolarGrid, PolarAngleAxis, Radar as RC,
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell,
} from "recharts";

const FEATURE_IMPORTANCE = [
  { name: "Network centrality", value: 92 },
  { name: "Velocity anomaly", value: 84 },
  { name: "Shared identifiers", value: 78 },
  { name: "Pass-through ratio", value: 71 },
  { name: "Counterparty conc.", value: 63 },
  { name: "Cycle membership", value: 58 },
  { name: "Amount outlier", value: 49 },
];

export function Models() {
  const { dataset, toast } = useApp();
  const [selected, setSelected] = useState<string | null>(null);
  if (!dataset) return <div className="fg-loading">Loading…</div>;

  const models = dataset.models;
  const best = [...models].sort((a, b) => b.rocAuc - a.rocAuc)[0];
  const focus = models.find((m) => m.name === selected) ?? best;

  const radarData = models.map((m) => ({ model: m.name, AUC: m.rocAuc * 100, P: m.precision * 100, R: m.recall * 100, F1: m.f1 * 100 }));

  return (
    <div className="fg-page">
      <div className="fg-kpi-grid fg-kpi-4">
        {models.map((m) => (
          <button
            key={m.name}
            className={`fg-card fg-card-interactive fg-stat ${selected === m.name ? "active" : ""}`}
            onClick={() => { setSelected(selected === m.name ? null : m.name); toast(`Focused on ${m.name}.`, "info"); }}
          >
            <div className="fg-stat-top">
              <span className="fg-stat-ico" style={{ background: m.name === best.name ? "rgba(139,92,246,0.18)" : "rgba(99,102,241,0.12)", color: m.name === best.name ? "#8b5cf6" : "#6366f1" }}>
                {m.name === best.name ? <Star size={18} /> : <Cpu size={18} />}
              </span>
              {selected === m.name && <CheckCircle2 size={16} className="fg-stat-arrow" style={{ color: "var(--good)" }} />}
            </div>
            <div className="fg-stat-value">{(m.rocAuc * 100).toFixed(1)}%</div>
            <div className="fg-stat-label">{m.name}</div>
            <div className="fg-stat-sub">ROC-AUC · {m.name === best.name ? "best performer" : "baseline"}</div>
          </button>
        ))}
      </div>

      <div className="fg-grid-2">
        <Card title="Model benchmarks (ROC-AUC)" icon={LineChart} className="fg-chart-card">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={models.map((m) => ({ name: m.name, rocAuc: (m.rocAuc * 100).toFixed(1) }))} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} interval={0} />
              <YAxis domain={[80, 100]} tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 8, fontSize: 12 }} cursor={{ fill: "#1e293b55" }} />
              <Bar dataKey="rocAuc" radius={[6, 6, 0, 0]}>
                {models.map((m, i) => <Cell key={i} fill={m.name === focus.name ? "#8b5cf6" : "#6366f1"} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Performance radar" icon={Activity} className="fg-chart-card">
          <ResponsiveContainer width="100%" height={240}>
            <RadarChart data={radarData} outerRadius={75}>
              <PolarGrid stroke="#1e293b" />
              <PolarAngleAxis dataKey="model" tick={{ fill: "#64748b", fontSize: 9 }} />
              <RC dataKey="AUC" stroke="#f43f5e" fill="#f43f5e" fillOpacity={0.2} />
              <RC dataKey="F1" stroke="#34d399" fill="#34d399" fillOpacity={0.15} />
              <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 8, fontSize: 12 }} />
            </RadarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <Card title="Model metrics detail" icon={Gauge} className="fg-chart-card">
        <div className="fg-models-table">
          <div className="fg-models-row fg-models-head">
            <span>Model</span><span>ROC-AUC</span><span>Precision</span><span>Recall</span><span>F1</span>
          </div>
          {models.map((m) => (
            <button
              key={m.name}
              className={`fg-models-row ${selected === m.name ? "active" : ""}`}
              onClick={() => { setSelected(selected === m.name ? null : m.name); toast(`Focused on ${m.name}.`, "info"); }}
            >
              <span className="fg-models-name">{m.name}</span>
              <span>{(m.rocAuc * 100).toFixed(1)}%</span>
              <span>{(m.precision * 100).toFixed(1)}%</span>
              <span>{(m.recall * 100).toFixed(1)}%</span>
              <span>{(m.f1 * 100).toFixed(1)}%</span>
            </button>
          ))}
        </div>
        {focus && (
          <div className="fg-models-focus">
            <TrendingUp size={14} style={{ color: "var(--accent)" }} />
            <span>
              <strong>{focus.name}</strong> — ROC-AUC {(focus.rocAuc * 100).toFixed(1)}%,
              Precision {(focus.precision * 100).toFixed(1)}%,
              Recall {(focus.recall * 100).toFixed(1)}%,
              F1 {(focus.f1 * 100).toFixed(1)}%.
              {focus.name === best.name ? " Best performer in the ensemble." : " Baseline model."}
            </span>
          </div>
        )}
        <p className="fg-muted fg-models-note">
          The Calibrated Ensemble fuses graph rules (35%), XGBoost (30%), Isolation Forest (15%) and GraphSAGE (20%).
          Metrics are measured on the synthetic training split — a regression harness, not a claim of real-world accuracy.
        </p>
      </Card>

      <Card title="Feature importance" icon={Cpu} className="fg-chart-card">
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={FEATURE_IMPORTANCE} layout="vertical" margin={{ top: 4, right: 16, left: 10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
            <XAxis type="number" domain={[0, 100]} tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="name" tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} width={120} />
            <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 8, fontSize: 12 }} cursor={{ fill: "#1e293b55" }} />
            <Bar dataKey="value" radius={[0, 6, 6, 0]} fill="#0ea5e9" />
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}
