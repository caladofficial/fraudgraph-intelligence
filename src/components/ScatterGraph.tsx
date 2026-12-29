// FraudGraph Intelligence — ScatterGraph.
// Scatter-plot data representation: entities plotted by velocity (x) and
// fraud score (y), with connection lines drawn between linked entities
// (shared device/IP, transactions, ownership). Click a node to inspect.
import { useMemo } from "react";
import { useApp } from "../lib/store";
import { analyzeEntity } from "../lib/detection";
import { RISK_COLOR } from "../lib/format";
import type { RiskLevel } from "../lib/types";
import { Layers, Maximize, Info } from "lucide-react";

interface Node {
  id: string;
  label: string;
  x: number; // velocity score 0..100
  y: number; // fraud score 0..100
  risk: number;
  level: RiskLevel;
  type: string;
}

export function ScatterGraph() {
  const { dataset, selected, selectedId } = useApp();

  const { nodes, edges } = useMemo(() => {
    if (!dataset) return { nodes: [] as Node[], edges: [] as { s: string; t: string; type: string }[] };
    // compute verdicts for positions
    const verdicts = dataset.entities.map((e) => ({ entity: e, v: analyzeEntity(e, dataset) }));
    const nodes: Node[] = verdicts.map((x) => ({
      id: x.entity.id,
      label: x.entity.label,
      x: Math.min(100, x.v.features.velocityScore),
      y: x.v.fraudScore,
      risk: x.v.fraudScore,
      level: x.v.riskLevel,
      type: x.entity.type,
    }));
    // edges: relations between entities
    const edges = dataset.relations
      .filter((r) => dataset.entities.some((e) => e.id === r.source) && dataset.entities.some((e) => e.id === r.target))
      .map((r) => ({ s: r.source, t: r.target, type: r.type }));
    return { nodes, edges };
  }, [dataset]);

  if (!dataset) return <div className="fg-loading">Loading…</div>;

  const W = 760;
  const H = 460;
  const pad = { l: 44, r: 16, t: 16, b: 36 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;

  const sx = (v: number) => pad.l + (v / 100) * innerW;
  const sy = (v: number) => pad.t + innerH - (v / 100) * innerH;

  const nodeById = new Map(nodes.map((n) => [n.id, n]));

  return (
    <div className="fg-scatter-page">
      <div className="fg-scatter-controls">
        <span className="fg-control-label"><Layers size={14} /> Scatter-connection map</span>
        <span className="fg-muted fg-scatter-hint"><Info size={13} /> X = velocity · Y = fraud score · lines = connections</span>
      </div>

      <div className="fg-scatter-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} className="fg-scatter-svg" preserveAspectRatio="xMidYMid meet">
          {/* grid */}
          {[0, 20, 40, 60, 80, 100].map((v) => (
            <g key={v}>
              <line x1={sx(v)} y1={pad.t} x2={sx(v)} y2={pad.t + innerH} stroke="#1e293b" strokeWidth={1} strokeDasharray={v === 0 ? "0" : "3 3"} />
              <line x1={pad.l} y1={sy(v)} x2={pad.l + innerW} y2={sy(v)} stroke="#1e293b" strokeWidth={1} strokeDasharray={v === 0 ? "0" : "3 3"} />
            </g>
          ))}

          {/* axes labels */}
          <text x={pad.l} y={H - 8} fill="#64748b" fontSize={11}>Velocity →</text>
          <text x={8} y={pad.t + 4} fill="#64748b" fontSize={11} transform={`rotate(-90 8 ${pad.t + 4})`}>Fraud score</text>

          {/* risk zones */}
          <rect x={sx(0)} y={sy(60)} width={sx(100) - sx(0)} height={sy(0) - sy(60)} fill="rgba(255,77,94,0.04)" />
          <rect x={sx(0)} y={sy(80)} width={sx(100) - sx(0)} height={sy(60) - sy(80)} fill="rgba(255,77,94,0.06)" />

          {/* connection lines */}
          {edges.map((e, i) => {
            const a = nodeById.get(e.s);
            const b = nodeById.get(e.t);
            if (!a || !b) return null;
            const isActive = selectedId && (e.s === selectedId || e.t === selectedId);
            const other = !selectedId || (e.s === selectedId ? b.id : a.id);
            const dim = selectedId && other !== selectedId;
            return (
              <line
                key={i}
                x1={sx(a.x)} y1={sy(a.y)}
                x2={sx(b.x)} y2={sy(b.y)}
                stroke={isActive ? RISK_COLOR[a.level] : "#334155"}
                strokeWidth={isActive ? 1.6 : 0.7}
                opacity={dim ? 0.08 : isActive ? 0.8 : 0.35}
              />
            );
          })}

          {/* nodes */}
          {nodes.map((n) => {
            const isSel = selectedId === n.id;
            const dim = selectedId && !isSel;
            const cx = sx(n.x);
            const cy = sy(n.y);
            const color = RISK_COLOR[n.level];
            const r = 7;
            return (
              <g key={n.id} opacity={dim ? 0.25 : 1} style={{ cursor: "pointer" }} onClick={() => selected(n.id)}>
                {isSel && <circle cx={cx} cy={cy} r={r + 6} fill="none" stroke={color} strokeWidth={1.5} opacity={0.5} />}
                <circle cx={cx} cy={cy} r={r} fill={color} fillOpacity={0.85} stroke={color} strokeWidth={isSel ? 2.5 : 1} strokeOpacity={0.4} />
                <text x={cx} y={cy - r - 5} fill="#cbd5e1" fontSize={9} textAnchor="middle" style={{ pointerEvents: "none" }}>
                  {n.label.length > 18 ? n.label.slice(0, 17) + "…" : n.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="fg-scatter-legend">
        <div className="fg-legend-title"><Layers size={13} /> Risk zones</div>
        {(["critical", "high", "medium", "low"] as RiskLevel[]).map((l) => (
          <div key={l} className="fg-legend-row">
            <span className="fg-legend-dot" style={{ background: RISK_COLOR[l] }} />
            {l}
          </div>
        ))}
        <button className="fg-btn-sm" onClick={() => selected(null)}><Maximize size={13} /> Clear selection</button>
      </div>
    </div>
  );
}
