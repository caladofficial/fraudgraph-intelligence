// FraudGraph Intelligence — interactive Cytoscape network graph.
import { useEffect, useMemo, useRef, useState } from "react";
import cytoscape from "cytoscape";
import {
  ZoomIn, ZoomOut, Maximize, RefreshCw, Filter, Layers,
  Activity, X, Search,
} from "lucide-react";
import { useApp } from "../lib/store";
import { RISK_COLOR, RELATION_LABEL, ENTITY_ICON, initials } from "../lib/format";
import type { EntityType, RelationType } from "../lib/types";

const TYPE_SIZE: Record<EntityType, number> = {
  person: 26, wallet: 18, bank: 30, merchant: 22, exchange: 28,
  phone: 14, email: 14, device: 16, ip: 16, company: 24,
};

const EDGE_COLOR: Record<RelationType, string> = {
  transaction: "#64748b",
  owns: "#7c8aa5",
  registered_to: "#6b7280",
  communicates: "#5b6b8a",
  same_device: "#f59e0b",
  same_ip: "#0ea5e9",
  beneficiary: "#a855f7",
  employment: "#22c55e",
};

// simple union-find to group the ring into a community id
function computeCommunities(ids: string[], edges: { s: string; t: string }) {
  const parent = new Map<string, string>();
  ids.forEach((i) => parent.set(i, i));
  const find = (x: string) => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x) as string)!); x = parent.get(x)!; } return x; };
  const union = (a: string, b: string) => { const ra = find(a), rb = find(b); if (ra !== rb) parent.set(ra, rb); };
  edges.forEach((e) => union(e.s, e.t));
  const comp = new Map<string, number>();
  ids.forEach((i) => { const r = find(i); if (!comp.has(r)) comp.set(r, comp.size); });
  return ids.map((i) => comp.get(find(i))!);
}

export function GraphView() {
  const { dataset, selectedId, selected, minRisk, setMinRisk, showLegit, setShowLegit, selectedCommunity, setSelectedCommunity, toast } = useApp();
  const hostRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<cytoscape.Core | null>(null);
  const [communities, setCommunities] = useState<{ id: string; label: string; size: number; color: string }[]>([]);
  const [search, setSearch] = useState("");

  const els = useMemo(() => {
    if (!dataset) return [];
    const risky = dataset.entities.filter((e: any) => e.riskScore >= minRisk);
    const visible = risky.filter((e: any) => showLegit || e.riskScore >= 60);
    const ids = visible.map((e: any) => e.id);
    const comm = computeCommunities(ids, dataset.relations.filter((r: any) => ids.includes(r.source) && ids.includes(r.target)).map((r: any) => ({ s: r.source, t: r.target })));
    visible.forEach((e: any, i: number) => (e.__comm = comm[i]));
    return visible;
  }, [dataset, minRisk, showLegit]);

  // build cytoscape elements
  useEffect(() => {
    if (!hostRef.current || !dataset) return;
    const nodes = els.map((e: any) => ({
      data: {
        id: e.id,
        label: e.label.length > 16 ? e.label.slice(0, 15) + "…" : e.label,
        fullLabel: e.label,
        type: e.type,
        risk: e.riskScore,
        status: e.status,
        comm: e.__comm,
        color: RISK_COLOR[e.riskLevel],
        size: TYPE_SIZE[e.type as EntityType],
        isRing: e.riskScore >= 60,
      },
    }));
    const edges = dataset.relations
      .filter((r: any) => els.some((e: any) => e.id === r.source) && els.some((e: any) => e.id === r.target))
      .map((r: any) => ({
        data: {
          id: r.id,
          source: r.source,
          target: r.target,
          type: r.type,
          weight: r.weight,
          color: EDGE_COLOR[r.type as RelationType],
          label: RELATION_LABEL[r.type as RelationType],
        },
      }));

    if (cyRef.current) cyRef.current.destroy();
    const cy = cytoscape({
      container: hostRef.current,
      elements: [...nodes, ...edges],
      layout: { name: "cose", animate: true, nodeRepulsion: 8000, idealEdgeLength: 70, padding: 30 },
      style: [
        { selector: "node", style: {
          "label-wrap": "none", "text-valign": "center", "text-halign": "center",
          "color": "#cbd5e1", "font-size": 9, "font-weight": 600,
          "border-width": (ele: any) => (ele.data("isRing") ? 2 : 0),
          "border-color": (ele: any) => ele.data("color"),
          "background-color": (ele: any) => ele.data("color"),
          "width": (ele: any) => ele.data("size"),
          "height": (ele: any) => ele.data("size"),
          "text-outline-color": "#0b1120", "text-outline-width": 2,
        } },
        { selector: "edge", style: {
          width: (ele: any) => Math.min(2.5, ele.data("weight") / 3),
          "line-color": (ele: any) => ele.data("color"),
          "target-arrow-color": (ele: any) => ele.data("color"),
          "target-arrow-shape": "triangle",
          "arrow-scale": 0.7,
          "curve-style": "bezier",
          opacity: 0.55,
        } },
        { selector: ".selected", style: { "border-width": 4, "border-color": "#f8fafc" } },
        { selector: ".dim", style: { opacity: 0.12 } },
        { selector: "edge.dim", style: { opacity: 0.05 } },
      ],
      wheelSensitivity: 0.2,
      minZoom: 0.2,
      maxZoom: 3,
    });

    cy.on("tap", "node", (evt) => selected(evt.target.data("id")));
    cy.on("tap", (evt) => { if (evt.target === cy) selected(null); });
    cy.fit(undefined, 40);
    cyRef.current = cy;

    // compute community list
    const byComm = new Map<number, number>();
    els.forEach((e: any) => byComm.set(e.__comm, (byComm.get(e.__comm) ?? 0) + 1));
    const palette = ["#f43f5e", "#f59e0b", "#8b5cf6", "#0ea5e9", "#22c55e", "#ec4899", "#14b8a6"];
    setCommunities(
      Array.from(byComm.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([id, size], i) => ({ id: String(id), label: `Cluster ${i + 1}`, size, color: palette[i % palette.length] }))
    );

    return () => { cy.destroy(); cyRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset, minRisk, showLegit, els]);

  // highlight selected node / community
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.elements().removeClass("selected dim");
    if (selectedId) {
      cy.$(`node[id="${selectedId}"]`).addClass("selected");
      // dim non-neighbors
      const neigh = new Set<string>();
      cy.getElementById(selectedId).closedNeighborhood().nodes().forEach((n: any) => neigh.add(n.id()));
      cy.elements().forEach((el: any) => {
        if (el.isNode() && !neigh.has(el.id())) el.addClass("dim");
        else if (el.isEdge() && !neigh.has(el.source().id()) && !neigh.has(el.target().id())) el.addClass("dim");
      });
      cy.animate({ center: { eles: cy.getElementById(selectedId) }, zoom: Math.max(cy.zoom(), 1.2) }, { duration: 400 });
    }
    if (selectedCommunity !== null) {
      cy.elements().removeClass("comm-dim");
      cy.nodes().forEach((n: any) => {
        const c = n.data("comm");
        n.toggleClass("comm-dim", String(c) !== String(selectedCommunity));
      });
      cy.edges().forEach((e: any) => {
        const cs = e.source().data("comm");
        const ct = e.target().data("comm");
        e.toggleClass("comm-dim", String(cs) !== String(selectedCommunity) || String(ct) !== String(selectedCommunity));
      });
      cy.style().selector(".comm-dim").style({ opacity: 0.08 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, selectedCommunity, els]);

  const zoomBy = (f: number) => cyRef.current?.zoom({ focalPoint: { x: 0.5, y: 0.5 }, zoomFactor: f });
  const reset = () => { cyRef.current?.fit(undefined, 40); selected(null); setSelectedCommunity(null); };

  return (
    <div className="fg-graph-page">
      {/* Controls */}
      <div className="fg-graph-controls">
        <div className="fg-control-group">
          <span className="fg-control-label"><Filter size={14} /> Risk threshold</span>
          <input type="range" min={0} max={90} value={minRisk} onChange={(e) => setMinRisk(Number(e.target.value))} className="fg-range" />
          <span className="fg-range-val">{minRisk}+</span>
        </div>
        <label className="fg-check">
          <input type="checkbox" checked={showLegit} onChange={(e) => setShowLegit(e.target.checked)} />
          <span>Show low-risk (clean) entities</span>
        </label>
      </div>

      <div className="fg-graph-grid">
        {/* Canvas */}
        <div className="fg-graph-canvas-wrap">
          <div ref={hostRef} className="fg-graph-canvas" />
          <div className="fg-graph-toolbar">
            <button className="fg-icon-btn" title="Zoom in" onClick={() => zoomBy(1.2)}><ZoomIn size={18} /></button>
            <button className="fg-icon-btn" title="Zoom out" onClick={() => zoomBy(0.8)}><ZoomOut size={18} /></button>
            <button className="fg-icon-btn" title="Fit view" onClick={reset}><Maximize size={18} /></button>
            <button className="fg-icon-btn" title="Re-layout" onClick={() => { cyRef.current?.layout({ name: "cose", animate: true }).run(); toast("Graph re-layouted.", "info"); }}><RefreshCw size={18} /></button>
          </div>
          <div className="fg-graph-legend">
            <div className="fg-legend-title"><Layers size={13} /> Legend</div>
            {Object.entries(ENTITY_ICON).map(([t, ico]) => (
              <div key={t} className="fg-legend-row"><span className={`fg-legend-ico fg-ico-${t}`} />{t}</div>
            ))}
            <div className="fg-legend-divider" />
            {(["critical", "high", "medium", "low"] as const).map((l) => (
              <div key={l} className="fg-legend-row"><span className="fg-legend-dot" style={{ background: RISK_COLOR[l] }} />{l}</div>
            ))}
          </div>
        </div>

        {/* Side panel */}
        <div className="fg-graph-side">
          <div className="fg-card">
            <div className="fg-card-head"><Activity size={16} className="fg-card-icon" /><h3 className="fg-card-title">Clusters</h3></div>
            <div className="fg-comm-list">
              {communities.map((c) => (
                <button
                  key={c.id}
                  className={`fg-comm-item ${selectedCommunity === c.id ? "active" : ""}`}
                  onClick={() => setSelectedCommunity(selectedCommunity === c.id ? null : c.id)}
                >
                  <span className="fg-comm-dot" style={{ background: c.color }} />
                  <span className="fg-comm-label">{c.label}</span>
                  <span className="fg-comm-count">{c.size}</span>
                </button>
              ))}
              {communities.length === 0 && <p className="fg-muted">No clusters at this threshold.</p>}
            </div>
          </div>

          <div className="fg-card">
            <div className="fg-card-head"><Search size={16} className="fg-card-icon" /><h3 className="fg-card-title">Find entity</h3></div>
            <input
              className="fg-input"
              placeholder="Search entities…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <div className="fg-search-results">
                {els
                  .filter((e: any) => e.label.toLowerCase().includes(search.toLowerCase()) || e.id.includes(search.toLowerCase()))
                  .slice(0, 8)
                  .map((e: any) => (
                    <button key={e.id} className="fg-search-row" onClick={() => { selected(e.id); setSearch(""); }}>
                      <span className="fg-legend-dot" style={{ background: RISK_COLOR[e.riskLevel] }} />
                      <span>{e.label}</span>
                      <span className="fg-muted">{Math.round(e.riskScore)}</span>
                    </button>
                  ))}
                {els.filter((e: any) => e.label.toLowerCase().includes(search.toLowerCase())).length === 0 && (
                  <p className="fg-muted">No matches.</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export { initials };
