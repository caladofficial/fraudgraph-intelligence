// FraudGraph Intelligence — app root + routing.
import { useEffect, useState } from "react";
import { HashRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AppProvider, useApp } from "./lib/store";
import { Layout } from "./components/Layout";
import { Toasts } from "./components/Toasts";
import { EntityDetail } from "./components/EntityDetail";
import { Globe } from "./components/Globe";
import { Dashboard } from "./pages/Dashboard";
import { Detection } from "./pages/Detection";
import { GraphView } from "./components/GraphView";
import { Alerts } from "./pages/Alerts";
import { Cases } from "./pages/Cases";
import { Risk } from "./pages/Risk";
import { Models } from "./pages/Models";
import { Timeline } from "./pages/Timeline";
import { Login } from "./pages/Login";
import { Landing } from "./pages/Landing";
import { Register } from "./pages/Register";
import { Forgot } from "./pages/Forgot";
import { Radar } from "lucide-react";

function Splash() {
  return (
    <div className="fg-splash">
      {/* reference image backdrop */}
      <div className="fg-splash-art">
        <img src="/design/circles-beige.jpg" alt="" />
      </div>
      <div className="fg-splash-inner">
        <Globe size={180} />
        <h1>FraudGraph <span>Intelligence</span></h1>
        <p className="fg-splash-sub">Harmonizing entity relationship graph…</p>
        <div className="fg-splash-bar"><span /></div>
        <div className="fg-splash-dots">
          <span className="fg-dot" />
          <span className="fg-dot" />
          <span className="fg-dot" />
        </div>
      </div>
    </div>
  );
}

function Shell() {
  const { loading, authed, setAuthed, selectedId } = useApp();
  const [navOpen, setNavOpen] = useState(false);
  const loc = useLocation();

  useEffect(() => { setNavOpen(false); }, [loc.pathname]);

  if (loading) return <Splash />;

  // Auth pages render standalone (no app shell)
  if (loc.pathname === "/login" || loc.pathname === "/register" || loc.pathname === "/forgot") {
    return (
      <>
        <Routes>
          <Route path="/login" element={<Login onAuthed={() => setAuthed(true)} />} />
          <Route path="/register" element={<Register onAuthed={() => setAuthed(true)} />} />
          <Route path="/forgot" element={<Forgot />} />
        </Routes>
        <Toasts />
      </>
    );
  }

  // Landing homepage when not authenticated
  if (!authed) {
    return (
      <>
        <Landing />
        <Toasts />
      </>
    );
  }

  // Authenticated app shell
  return (
    <>
      <Layout navOpen={navOpen} onToggleNav={() => setNavOpen((o) => !o)}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/detection" element={<Detection />} />
          <Route path="/graph" element={<GraphView />} />
          <Route path="/alerts" element={<Alerts />} />
          <Route path="/cases" element={<Cases />} />
          <Route path="/risk" element={<Risk />} />
          <Route path="/models" element={<Models />} />
          <Route path="/timeline" element={<Timeline />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
      {selectedId && <EntityDetail />}
      <Toasts />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <HashRouter>
        <Shell />
      </HashRouter>
    </AppProvider>
  );
}
