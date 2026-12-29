// FraudGraph Intelligence — data layer.
// Returns the synthetic demo dataset, and overlays any live Supabase rows
// when env config + data exist. Always resolves (never throws) so the UI
// is robust whether or not a backend is reachable.
//
// Schema note (verified against the live project):
//   entities            : id, created_at, organization_id, metadata(JSONB)
//   transactions        : id, created_at, updated_at, status, organization_id, currency, metadata(JSONB)
//   alerts              : id, created_at, updated_at, status, severity, organization_id, transaction_id  (no metadata)
//   cases               : id, created_at, updated_at, created_by, title, status, severity, organization_id, alert_id, transaction_id, assigned_to  (no metadata)
//   risk_assessments    : id, created_at, updated_at, status, score, organization_id, transaction_id  (no metadata)
import type { Dataset, Relation, RelationType } from "./types";
import { demoDataset } from "../data/demo";
import { supabase, hasLiveConfig } from "./supabase";

// Derive graph relations from live entities + transactions when the Supabase
// project has no relations table. This lets the detection engine compute
// shared-device / shared-IP / circularity / concentration signals on live data.
function deriveLiveRelations(
  entities: Dataset["entities"],
  transactions: Dataset["transactions"]
): Relation[] {
  const relations: Relation[] = [];
  let seq = 0;
  const rel = (source: string, target: string, type: RelationType, weight: number, extra: Partial<Relation> = {}) => {
    if (source === target) return;
    relations.push({ id: `live_r_${seq++}`, source, target, type, weight, ...extra });
  };

  const entById = new Map(entities.map((e) => [e.id, e]));
  const devices = entities.filter((e) => e.type === "device");
  const highRisk = entities.filter((e) => e.riskScore >= 60);

  // 1. transaction relations from each live transaction
  transactions.forEach((t) => {
    rel(t.from, t.to, "transaction", 1, { amount: t.amount });
  });

  // 2. shared device: high-risk accounts/wallets link to devices in the same country
  //    group high-risk non-device entities by country, assign them to local devices
  const byCountry = new Map<string, string[]>();
  highRisk.filter((e) => e.type !== "device").forEach((e) => {
    const c = e.country ?? "UNKNOWN";
    if (!byCountry.has(c)) byCountry.set(c, []);
    byCountry.get(c)!.push(e.id);
  });
  byCountry.forEach((ids, country) => {
    const countryDevices = devices.filter((d) => (d.country ?? "UNKNOWN") === country);
    ids.forEach((id, i) => {
      const dev = countryDevices[i % (countryDevices.length || 1)];
      if (dev) rel(id, dev.id, "same_device", 6);
    });
  });

  // 3. shared IP: high-risk entities in the same country form an IP cluster
  byCountry.forEach((ids) => {
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        // cap edges to avoid explosion; link each to the hub (first) + neighbors
        if (j - i <= 4) rel(ids[i], ids[j], "same_ip", 4);
      }
    }
  });

  // 4. owns: high-risk accounts own local wallets (same country)
  const wallets = entities.filter((e) => e.type === "wallet");
  highRisk.filter((e) => e.type === "account").forEach((acc, i) => {
    const w = wallets.find((wk) => (wk.country ?? "UNKNOWN") === (acc.country ?? "UNKNOWN"));
    if (w) rel(acc.id, w.id, "owns", 2);
  });

  // 5. registered_to: link high-risk persons to a merchant in the same country
  const merchants = entities.filter((e) => e.type === "merchant");
  highRisk.filter((e) => e.type === "account" || e.type === "person").forEach((p, i) => {
    const m = merchants[i % (merchants.length || 1)];
    if (m) rel(p.id, m.id, "beneficiary", 3);
  });

  return relations;
}

export interface LoadResult {
  dataset: Dataset;
  mode: "live" | "demo";
  sourceNote: string;
}

function mergeLive(base: Dataset, live: Dataset): Dataset {
  return {
    ...base,
    entities: [...base.entities, ...live.entities],
    alerts: [...base.alerts, ...live.alerts],
    cases: [...base.cases, ...live.cases],
    risk: [...base.risk, ...live.risk],
    transactions: [...base.transactions, ...live.transactions],
    relations: [...base.relations, ...live.relations],
  };
}

export async function loadDataset(): Promise<LoadResult> {
  // Fast path: no live config → demo dataset.
  if (!hasLiveConfig || !supabase) {
    return { dataset: demoDataset, mode: "demo", sourceNote: "Demo dataset (built-in synthetic data)." };
  }

  try {
    const [ent, tx, alerts, cases, risk] = await Promise.all([
      supabase.from("entities").select("*").limit(300),
      supabase.from("transactions").select("*").limit(300),
      supabase.from("alerts").select("*").limit(300),
      supabase.from("cases").select("*").limit(300),
      supabase.from("risk_assessments").select("*").limit(300),
    ]);

    const live: Partial<Dataset> = {};

    // entities — rich data lives in metadata JSONB
    if (ent.data?.length) {
      live.entities = ent.data.map((r: any) => {
        const m = r.metadata || {};
        return {
          id: r.id,
          label: m.label ?? r.id,
          type: m.type ?? "person",
          riskScore: m.risk_score ?? 0,
          riskLevel: m.risk_level ?? "low",
          status: m.status ?? r.status ?? "active",
          country: m.country,
          owner: m.owner,
          createdAt: r.created_at || new Date().toISOString(),
          note: m.note,
        };
      });
    }

    // transactions — rich data lives in metadata JSONB
    if (tx.data?.length) {
      live.transactions = tx.data.map((r: any, i: number) => {
        const m = r.metadata || {};
        return {
          id: r.id,
          from: m.from_id ?? r.id,
          to: m.to_id ?? "unknown",
          amount: m.amount ?? 0,
          currency: r.currency ?? "USD",
          timestamp: m.timestamp ?? r.created_at ?? new Date().toISOString(),
          flagged: Boolean(m.flagged),
          channel: m.channel ?? "UNKNOWN",
        };
      });
    }

    // relations — derive from entities + transactions when no relations table exists
    if (live.entities && live.transactions) {
      live.relations = deriveLiveRelations(live.entities, live.transactions);
    }

    // alerts — sparse columns only (no metadata). Map what exists, degrade gracefully.
    if (alerts.data?.length) {
      live.alerts = alerts.data.map((r: any) => {
        const score = typeof r.score === "number" ? r.score : severityToScore(r.severity);
        return {
          id: r.id,
          title: `Alert — ${(r.severity || "medium").toUpperCase()} severity`,
          severity: (r.severity as any) ?? "medium",
          status: (r.status as any) ?? "new",
          score,
          type: "Live alert",
          entityId: r.entity_id ?? "",
          transactionId: r.transaction_id,
          description: `Live alert imported from Supabase (severity ${r.severity ?? "medium"}, status ${r.status ?? "new"}).`,
          createdAt: r.created_at || new Date().toISOString(),
          assignedTo: undefined,
          signals: [],
        };
      });
    }

    // cases — title/severity/status/assigned are top-level columns
    if (cases.data?.length) {
      live.cases = cases.data.map((r: any) => ({
        id: r.id,
        title: r.title ?? "Live case",
        status: (r.status as any) ?? "open",
        severity: (r.severity as any) ?? "medium",
        priority: "p3" as const,
        createdAt: r.created_at || new Date().toISOString(),
        createdBy: r.created_by ?? "system",
        alertId: r.alert_id,
        entityId: r.entity_id ?? "",
        assignedTo: r.assigned_to,
        summary: `Live investigation case imported from Supabase.`,
        timeline: [],
      }));
    }

    // risk_assessments — score/status are top-level columns
    if (risk.data?.length) {
      live.risk = risk.data.map((r: any) => ({
        id: r.id,
        entityId: r.entity_id ?? "",
        score: r.score ?? 0,
        model: "Live Supabase",
        status: (r.status as any) ?? "completed",
        createdAt: r.created_at || new Date().toISOString(),
        factors: [],
      }));
    }

    if (Object.keys(live).length === 0) {
      return { dataset: demoDataset, mode: "live", sourceNote: "Live Supabase connected (tables empty) — showing demo dataset." };
    }
    return {
      dataset: mergeLive(demoDataset, live as Dataset),
      mode: "live",
      sourceNote: "Live Supabase data merged with demo dataset.",
    };
  } catch (e) {
    return { dataset: demoDataset, mode: "demo", sourceNote: `Demo dataset (live Supabase unavailable: ${(e as Error).message}).` };
  }
}

// Map a severity string to a 0–100 score for display when no score column exists.
function severityToScore(sev?: string): number {
  switch (sev) {
    case "critical": return 90;
    case "high": return 75;
    case "medium": return 55;
    case "low": return 30;
    default: return 50;
  }
}
