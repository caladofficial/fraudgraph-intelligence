// FraudGraph Intelligence — Transaction Timeline page.
import { useMemo, useState } from "react";
import { useApp } from "../lib/store";
import { Card, EmptyState, RiskTag } from "../components/ui";
import { GitBranch, Search, Filter, ArrowLeftRight, TrendingUp } from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";
import { fmtMoney, fmtDateTime, relTime, fmtNum } from "../lib/format";

export function Timeline() {
  const { dataset, selected } = useApp();
  const [q, setQ] = useState("");
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [entityFilter, setEntityFilter] = useState<string>("all");

  const entName = (id: string) => dataset?.entities.find((e) => e.id === id)?.label ?? id;

  const filtered = useMemo(() => {
    if (!dataset) return [];
    return [...dataset.transactions]
      .filter((t) => !flaggedOnly || t.flagged)
      .filter((t) => entityFilter === "all" || t.from === entityFilter || t.to === entityFilter)
      .filter((t) => q === "" || entName(t.from).toLowerCase().includes(q.toLowerCase()) || entName(t.to).toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => +new Date(b.timestamp) - +new Date(a.timestamp));
  }, [dataset, flaggedOnly, entityFilter, q]);

  const volByDay = useMemo(() => {
    if (!dataset) return [];
    const days = Array.from({ length: 14 }, (_, i) => {
      const d = new Date(Date.now() - (13 - i) * 86400000);
      return { label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }), total: 0, flagged: 0 };
    });
    const idx = new Map(days.map((d, i) => [new Date(Date.now() - (13 - i) * 86400000).toISOString().slice(0, 10), d]));
    dataset.transactions.forEach((t) => {
      const k = t.timestamp.slice(0, 10); const d = idx.get(k); if (!d) return;
      d.total += t.amount; if (t.flagged) d.flagged += t.amount;
    });
    return days.map((d) => ({ ...d, total: Math.round(d.total / 1000), flagged: Math.round(d.flagged / 1000) }));
  }, [dataset]);

  if (!dataset) return <div className="fg-loading">Loading…</div>;

  const totalVol = filtered.reduce((s, t) => s + t.amount, 0);
  const flaggedCount = filtered.filter((t) => t.flagged).length;

  return (
    <div className="fg-page">
      <div className="fg-kpi-grid fg-kpi-3">
        <Card icon={GitBranch} title="Transactions shown" className="fg-stat"><div className="fg-stat-value big">{fmtNum(filtered.length)}</div></Card>
        <Card icon={TrendingUp} title="Volume (shown)" className="fg-stat"><div className="fg-stat-value big">{fmtMoney(totalVol)}</div></Card>
        <Card icon={ArrowLeftRight} title="Flagged" className="fg-stat"><div className="fg-stat-value big" style={{ color: "#f43f5e" }}>{flaggedCount}</div></Card>
      </div>

      <Card title="Transaction volume (14 days)" icon={TrendingUp} className="fg-chart-card">
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={volByDay} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="vt" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.5} /><stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} /></linearGradient>
              <linearGradient id="vf" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#f43f5e" stopOpacity={0.5} /><stop offset="95%" stopColor="#f43f5e" stopOpacity={0} /></linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 8, fontSize: 12 }} />
            <Area type="monotone" dataKey="total" stroke="#0ea5e9" strokeWidth={2} fill="url(#vt)" name="Total ($K)" />
            <Area type="monotone" dataKey="flagged" stroke="#f43f5e" strokeWidth={2} fill="url(#vf)" name="Flagged ($K)" />
          </AreaChart>
        </ResponsiveContainer>
      </Card>

      <Card className="fg-filters-bar" icon={Filter} title="Filter timeline">
        <div className="fg-filter-row">
          <div className="fg-search-wrap"><Search size={15} /><input className="fg-input" placeholder="Search counterparties…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <label className="fg-check"><input type="checkbox" checked={flaggedOnly} onChange={(e) => setFlaggedOnly(e.target.checked)} /><span>Flagged only</span></label>
          <select className="fg-input fg-select" value={entityFilter} onChange={(e) => setEntityFilter(e.target.value)}>
            <option value="all">All entities</option>
            {dataset.entities.filter((e) => e.riskScore >= 60).map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
          </select>
        </div>
      </Card>

      <Card className="fg-txn-stream">
        {filtered.length === 0 ? <EmptyState icon={GitBranch} text="No transactions match your filters." /> : (
          <div className="fg-txn-flow">
            {filtered.slice(0, 80).map((t) => (
              <button key={t.id} className={`fg-txn-item ${t.flagged ? "flagged" : ""}`} onClick={() => selected(t.from)}>
                <div className="fg-txn-flow-side">
                  <span className="fg-txn-arrow">{t.from === entityFilter ? "→" : "←"}</span>
                  <div className="fg-txn-flow-main">
                    <span className="fg-txn-flow-title">{entName(t.from)} <ArrowLeftRight size={11} /> {entName(t.to)}</span>
                    <span className="fg-muted">{t.channel} · {fmtDateTime(t.timestamp)} · {relTime(t.timestamp)}</span>
                  </div>
                </div>
                <div className="fg-txn-flow-right">
                  <span className="fg-txn-amt">{fmtMoney(t.amount)}</span>
                  {t.flagged && <RiskTag score={85} />}
                </div>
              </button>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
