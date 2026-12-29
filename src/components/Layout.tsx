// FraudGraph Intelligence — app layout shell (sidebar + topbar + outlet).
import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Network, Activity, Briefcase, ShieldCheck,
  GitBranch, Cpu, Sun, Moon, LogOut, Menu, X, Radar,
} from "lucide-react";
import { useApp } from "../lib/store";
import { dataMode } from "../lib/supabase";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/detection", label: "Detection", icon: Radar },
  { to: "/graph", label: "Network Graph", icon: Network },
  { to: "/alerts", label: "Alerts", icon: Activity },
  { to: "/cases", label: "Cases", icon: Briefcase },
  { to: "/risk", label: "Risk & Detection", icon: ShieldCheck },
  { to: "/models", label: "ML Models", icon: Cpu },
  { to: "/timeline", label: "Transaction Timeline", icon: GitBranch },
];

export function Layout({ navOpen, onToggleNav, children }: { navOpen: boolean; onToggleNav: () => void; children: React.ReactNode }) {
  const { dark, toggleDark, result, toast } = useApp();
  const loc = useLocation();
  const current = NAV.find((n) => (n.end ? loc.pathname === n.to : loc.pathname.startsWith(n.to) && n.to !== "/"));

  return (
    <div className="fg-shell" data-dark={dark}>
      {/* Sidebar */}
      <aside className={`fg-sidebar ${navOpen ? "nav-open" : ""}`}>
        <div className="fg-brand">
          <div className="fg-logo">
            <Radar size={22} />
          </div>
          <div className="fg-brand-text">
            <strong>FraudGraph</strong>
            <span>Intelligence</span>
          </div>
        </div>

        <nav className="fg-nav">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) => `fg-nav-item ${isActive ? "active" : ""}`}
            >
              <n.icon size={18} />
              <span>{n.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="fg-side-foot">
          <div className="fg-mode-chip">
            <span className={`fg-mode-dot ${dataMode}`} />
            {dataMode === "live" ? "Live data" : "Demo mode"}
          </div>
          <button className="fg-nav-item" onClick={() => { toast("Signed out (demo session).", "info"); }}>
            <LogOut size={18} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="fg-main">
        <header className="fg-topbar">
          <button className="fg-icon-btn fg-burger" onClick={onToggleNav} aria-label="Menu">
            {loc.pathname === "/login" ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="fg-topbar-title">
            {current?.icon && <current.icon size={18} />}
            <h1>{current?.label ?? "FraudGraph Intelligence"}</h1>
          </div>
          <div className="fg-topbar-right">
            <span className="fg-mode-chip mobile-only">
              <span className={`fg-mode-dot ${dataMode}`} />
              {dataMode === "live" ? "Live" : "Demo"}
            </span>
            {result && <span className="fg-source" title={result.sourceNote}>{result.sourceNote}</span>}
            <button className="fg-icon-btn" onClick={toggleDark} aria-label="Toggle theme">
              {dark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>
        </header>
        <main className="fg-content">{children}</main>
      </div>
    </div>
  );
}
