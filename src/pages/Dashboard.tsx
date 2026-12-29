// FraudGraph Intelligence — Dashboard page.
import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Activity, AlertTriangle, Briefcase, ShieldAlert, Users, TrendingUp,
  ArrowUpRight, Network, Clock,
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, CartesianGrid,
} from "recharts";
import { useApp } from "../lib/store";
import { Card, Avatar, SeverityDot, SeverityTag, StatusPill, EmptyState } from "../components/ui";
import { RISK_COLOR, SEVERITY_COLOR, fmtNum, fmtMoney, relTime } from "../lib/format";

function StatCard({ icon: Ico, label, value, sub, tone, to }: {
  icon: any; label: string; value: string; sub?: string; tone: string; to: string;
}) {
  return (
    <Link to={to} className="fg-card fg-card-interactive fg-stat">
      <div className="fg-stat-top">
        <span className="fg-stat-ico" style={{ background: `${tone}22`, color: tone }}><Ico size={20} /></span>
        <ArrowUpRight size={16} className="fg-stat-arrow" />
      </div>
      <div className="fg-stat-value">{value}</div>
      <div className="fg-stat-label">{label}</div>
      {sub && <div className="fg-stat-sub">{sub}</div>}
    </Link>
  );
}

export function Dashboard() {
  const { dataset, selected } = useApp();
  if (!dataset) return <div className="fg-loading">Loading…</div>;

  const { entities, alerts, cases, transactions } = dataset;
  const flagged = entities.filter((e) => e.riskScore >= 60);
  const openAlerts = alerts.filter((a) => a.status === "new" || a.status === "investigating");
  const openCases = cases.filter((c) => c.status !== "closed");
  const flaggedTx = transactions.filter((t) => t.flagged);
  const totalVol = transactions.reduce((s, t) => s + t.amount, 0);
  const flaggedVol = flaggedTx.reduce((s, t) => s + t.amount, 0);

  // risk distribution by level
  const riskDist = (["critical", "high", "medium", "low"] as const).map((lvl) => ({
    name: lvl,
    count: entities.filter((e) => (e.riskScore >= 80 ? "critical" : e.riskScore >= 60 ? "high" : e.riskScore >= 35 ? "medium" : "low") === lvl).length,
    color: RISK_COLOR[lvl],
  }));

  // alerts over last 14 days
  const byDay = useMemo(() => {
    const days = Array.from({ length: 14 }, (_, i) => {
      const d = new Date(Date.now() - (13 - i) * 86400000);
      return { key: d.toISOString().slice(0, 10), label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }), alerts: 0, flagged: 0 };
    });
    const idx = new Map(days.map((d) => [d.key, d]));
    alerts.forEach((a) => { const k = a.createdAt.slice(0, 10); const d = idx.get(k); if (d) d.alerts++; });
    transactions.forEach((t) => { const k = t.timestamp.slice(0, 10); const d = idx.get(k); if (d && t.flagged) d.flagged++; });
    return days;
  }, [alerts, transactions]);

  // top risky entities
  const topRisky = [...entities].filter((e) => e.riskScore >= 60).sort((a, b) => b.riskScore - a.riskScore).slice(0, 6);

  return (
    <div className="fg-page">
      <div className="fg-kpi-grid">
        <StatCard icon={AlertTriangle} label="Open alerts" value={fmtNum(openAlerts.length)} sub={`${alerts.length} total detected`} tone="#f43f5e" to="/alerts" />
        <StatCard icon={Briefcase} label="Active cases" value={fmtNum(openCases.length)} sub={`${cases.length} total cases`} tone="#fb923c" to="/cases" />
        <StatCard icon={ShieldAlert} label="High-risk entities" value={fmtNum(flagged.length)} sub={`${entities.length} entities tracked`} tone="#8b5cf6" to="/graph" />
        <StatCard icon={TrendingUp} label="Flagged volume" value={fmtMoney(flaggedVol)} sub={`of ${fmtMoney(totalVol)} total`} tone="#0ea5e9" to="/timeline" />
      </div>

      <div className="fg-grid-2">
        <Card title="Alerts & flagged activity" icon={Activity} className="fg-chart-card">
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={byDay} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="ga" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gb" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 8, fontSize: 12 }} />
              <Area type="monotone" dataKey="alerts" stroke="#f43f5e" strokeWidth={2} fill="url(#ga)" name="Alerts" />
              <Area type="monotone" dataKey="flagged" stroke="#0ea5e9" strokeWidth={2} fill="url(#gb)" name="Flagged txns" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Risk distribution" icon={ShieldAlert} className="fg-chart-card">
          <div className="fg-pie-wrap">
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={riskDist} dataKey="count" nameKey="name" innerRadius={55} outerRadius={80} paddingAngle={3}>
                  {riskDist.map((d) => <Cell key={d.name} fill={d.color} stroke="none" />)}
                </Pie>
                <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 8, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="fg-legend-center">
              {riskDist.map((d) => (
                <div key={d.name} className="fg-legend-row"><span className="fg-legend-dot" style={{ background: d.color }} />{d.name} ({d.count})</div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      <div className="fg-grid-2">
        <Card title="Top risk entities" icon={Users}>
          {topRisky.length === 0 ? <EmptyState text="No high-risk entities." /> : (
            <div className="fg-list">
              {topRisky.map((e) => (
                <button key={e.id} className="fg-list-row fg-card-interactive" onClick={() => selected(e.id)}>
                  <Avatar entity={e} size={34} />
                  <div className="fg-list-main">
                    <span className="fg-list-title">{e.label}</span>
                    <span className="fg-muted">{e.type} · {e.status}</span>
                  </div>
                  <div className="fg-list-meter">
                    <div className="fg-meter">
                      <div className="fg-meter-track"><div className="fg-meter-fill" style={{ width: `${e.riskScore}%`, background: RISK_COLOR[e.riskLevel] }} /></div>
                    </div>
                    <span style={{ color: RISK_COLOR[e.riskLevel] }}>{Math.round(e.riskScore)}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
          <Link to="/graph" className="fg-link-row"><Network size={14} /> Explore full network graph <ArrowUpRight size={14} /></Link>
        </Card>

        <Card title="Recent alerts" icon={Activity}>
          <div className="fg-list">
            {[...alerts].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, 6).map((a) => {
              const ent = entities.find((e) => e.id === a.entityId);
              return (
                <button key={a.id} className="fg-list-row fg-card-interactive" onClick={() => selected(a.entityId)}>
                  <SeverityDot severity={a.severity} />
                  <div className="fg-list-main">
                    <span className="fg-list-title">{a.title}</span>
                    <span className="fg-muted">{ent?.label} · {relTime(a.createdAt)}</span>
                  </div>
                  <SeverityTag severity={a.severity} />
                </button>
              );
            })}
          </div>
          <Link to="/alerts" className="fg-link-row"><Clock size={14} /> View all alerts <ArrowUpRight size={14} /></Link>
        </Card>
      </div>

      <Card title="Alert severity breakdown" icon={AlertTriangle} className="fg-chart-card">
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={(["critical", "high", "medium", "low"] as const).map((s) => ({ name: s, count: alerts.filter((a) => a.severity === s).length, color: SEVERITY_COLOR[s] }))} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 8, fontSize: 12 }} cursor={{ fill: "#1e293b55" }} />
            <Bar dataKey="count" radius={[6, 6, 0, 0]}>
              {(["critical", "high", "medium", "low"] as const).map((s) => <Cell key={s} fill={SEVERITY_COLOR[s]} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}
