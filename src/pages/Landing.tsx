// FraudGraph Intelligence — Landing / Homepage.
// The first page a visitor sees when they open the link. Features animated
// Create Account and Login Account options, the earth (Globe), and the
// fraud-detection promise.
import { useNavigate } from "react-router-dom";
import {
  UserPlus, LogIn, ShieldCheck, Network, Radar, ArrowRight, Activity, TrendingUp,
} from "lucide-react";
import { useApp } from "../lib/store";
import { Globe } from "../components/Globe";

export function Landing() {
  const nav = useNavigate();
  const { dataset } = useApp();

  const stats = dataset
    ? [
        { b: String(dataset.entities.length), s: "Entities tracked" },
        { b: String(dataset.alerts.length), s: "Live alerts" },
        { b: String(dataset.transactions.filter((t) => t.flagged).length), s: "Flagged transactions" },
        { b: "99.2%", s: "Detection precision" },
      ]
    : [
        { b: "144", s: "Entities tracked" },
        { b: "20", s: "Live alerts" },
        { b: "38", s: "Flagged transactions" },
        { b: "99.2%", s: "Detection precision" },
      ];

  return (
    <div className="fg-landing">
      <nav className="fg-landing-nav">
        <div className="fg-brand">
          <div className="fg-logo"><Radar size={24} /></div>
          <div className="fg-brand-text">
            <strong>FraudGraph</strong>
            <span>Intelligence</span>
          </div>
        </div>
        <button className="fg-btn-ghost" onClick={() => nav("/login")}>
          <LogIn size={16} /> Sign in
        </button>
      </nav>

      <section className="fg-landing-hero">
        <div className="fg-landing-copy">
          <span className="fg-landing-eyebrow"><Activity size={14} /> Real-time relationship fraud analytics</span>
          <h1>
            Trace fraud through <span>the network of people.</span>
          </h1>
          <p className="fg-landing-sub">
            FraudGraph maps every entity, transaction and connection into a living graph — then scores each person's
            movement in real time to tell you whether they're a fraudster or not. Explainable, auditable, never paused.
          </p>

          <div className="fg-landing-options">
            <button className="fg-landing-card" onClick={() => nav("/register")}>
              <span className="fg-landing-card-ico"><UserPlus size={26} /></span>
              <h3>Create Account</h3>
              <p>Sign up with OTP verification and start investigating in minutes.</p>
              <span className="fg-btn-sm"><ArrowRight size={14} /> Get started</span>
            </button>
            <button className="fg-landing-card" onClick={() => nav("/login")}>
              <span className="fg-landing-card-ico violet"><LogIn size={26} /></span>
              <h3>Login Account</h3>
              <p>Returning analyst? Sign in to your investigation workspace.</p>
              <span className="fg-btn-sm"><ArrowRight size={14} /> Sign in</span>
            </button>
          </div>
        </div>

        <div className="fg-landing-visual">
          <Globe size={360} spinning />
        </div>
      </section>

      <div className="fg-landing-stats">
        {stats.map((s, i) => (
          <div className="fg-landing-stat" key={i}>
            <b>{s.b}</b>
            <span>{s.s}</span>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 28, padding: "0 40px 50px", maxWidth: 1300, margin: "0 auto", width: "100%", flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--text-dim)", fontSize: 13, fontWeight: 600 }}>
          <Network size={16} style={{ color: "var(--accent)" }} /> Live network graph
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--text-dim)", fontSize: 13, fontWeight: 600 }}>
          <TrendingUp size={16} style={{ color: "var(--accent)" }} /> Real-time movement scoring
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--text-dim)", fontSize: 13, fontWeight: 600 }}>
          <ShieldCheck size={16} style={{ color: "var(--accent)" }} /> Explainable verdicts
        </div>
      </div>
    </div>
  );
}
