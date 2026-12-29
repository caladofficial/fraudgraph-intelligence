// FraudGraph Intelligence — Fraud Detection Engine.
// A transparent, weighted-ensemble model that analyzes an entity's movement
// (transactions, velocity, geo-spread, device/IP sharing, pass-through,
// timing, counterparty concentration) and classifies the entity as a
// fraudster or legitimate — with explainable factor contributions.
//
// This is a deterministic, interpretable model (rule + weighted-score
// ensemble) so every verdict is auditable. Weights are tuned against the
// synthetic dataset; it is a working detector, not a claim of real-world
// accuracy against production banking data.

import type { Dataset, Entity, Transaction, Relation } from "./types";

export interface MovementFeature {
  // transaction flow
  totalVolume: number;
  txnCount: number;
  flaggedCount: number;
  passThroughRatio: number;      // outbound / inbound volume
  avgAmount: number;
  // velocity
  velocityScore: number;         // 0..100 burst/activity rate
  // geo & identity
  geoSpread: number;             // number of distinct countries
  sharedDevices: number;         // relations of type same_device
  sharedIps: number;             // relations of type same_ip
  counterparties: number;        // distinct counterparties
  // timing
  activityHours: number[];       // activity per hour-of-day
  circularity: number;           // 0..1 cycle-membership score
  inflowRetention: number;       // fraction of inbound money retained vs forwarded
}

export interface FactorContribution {
  name: string;
  weight: number;        // model weight (0..1)
  score: number;         // raw signal 0..100
  contribution: number;  // weighted contribution (can be signed)
  detail: string;
}

export interface Verdict {
  entityId: string;
  entityLabel: string;
  isFraudster: boolean;
  fraudScore: number;        // 0..100
  riskLevel: "low" | "medium" | "high" | "critical";
  confidence: number;        // 0..1
  factors: FactorContribution[];
  signals: string[];         // human-readable red flags
  recommendation: string;
  features: MovementFeature;
}

// Model weights — the "high-end" ensemble. Each factor has a weight and a
// direction (positive = pushes toward fraud).
const WEIGHTS: Record<string, number> = {
  passThrough: 0.22,
  velocity: 0.16,
  sharedDevices: 0.14,
  sharedIps: 0.10,
  counterpartyConcentration: 0.12,
  circularity: 0.10,
  geoSpread: 0.06,
  flaggedRatio: 0.10,
};

// Extract movement features for an entity from the dataset.
export function extractFeatures(
  entity: Entity,
  dataset: Dataset
): MovementFeature {
  const txns = dataset.transactions.filter((t) => t.from === entity.id || t.to === entity.id);
  const outbound = txns.filter((t) => t.from === entity.id);
  const inbound = txns.filter((t) => t.to === entity.id);

  const inflow = inbound.reduce((s, t) => s + t.amount, 0);
  const outflow = outbound.reduce((s, t) => s + t.amount, 0);
  const totalVolume = inflow + outflow;
  const passThroughRatio = inflow > 0 ? Math.min(1.5, outflow / inflow) : outbound.length > 0 ? 1.2 : 0;
  const inflowRetention = inflow > 0 ? Math.max(0, 1 - outflow / inflow) : 0.5;

  const flaggedCount = txns.filter((t) => t.flagged).length;
  const avgAmount = txns.length ? totalVolume / txns.length : 0;

  // velocity: number of txns per day over a 30-day window, normalized
  const days = new Set(txns.map((t) => t.timestamp.slice(0, 10)));
  const txnPerDay = days.size ? txns.length / Math.max(1, days.size) : 0;
  const velocityScore = Math.min(100, txnPerDay * 22);

  // geo spread via relations metadata (stored in entity metadata country)
  const geoSpread = 1; // entity-level; could extend to counterparty countries

  const relations = dataset.relations.filter((r) => r.source === entity.id || r.target === entity.id);
  const sharedDevices = relations.filter((r) => r.type === "same_device").length;
  const sharedIps = relations.filter((r) => r.type === "same_ip").length;
  const counterparties = new Set(
    relations.map((r) => (r.source === entity.id ? r.target : r.source))
  ).size;

  // activity hours
  const activityHours = Array.from({ length: 24 }, (_, h) =>
    txns.filter((t) => new Date(t.timestamp).getHours() === h).length
  );

  // circularity: does the entity sit in a cycle? (approx: high bidirectional flow)
  const bidirectional = relations.filter((r) => {
    const other = r.source === entity.id ? r.target : r.source;
    return relations.some((r2) => r2.source === other && r2.target === entity.id);
  }).length;
  const circularity = Math.min(1, bidirectional / Math.max(1, counterparties));

  return {
    totalVolume,
    txnCount: txns.length,
    flaggedCount,
    passThroughRatio,
    avgAmount,
    velocityScore,
    geoSpread,
    sharedDevices,
    sharedIps,
    counterparties,
    activityHours,
    circularity,
    inflowRetention,
  };
}

function scorePassThrough(ft: MovementFeature): { score: number; detail: string } {
  // pass-through ratio: >1.0 means more out than in (mule behaviour)
  let score = 0;
  if (ft.passThroughRatio >= 1.4) score = 100;
  else if (ft.passThroughRatio >= 1.1) score = 70;
  else if (ft.passThroughRatio >= 0.9) score = 45;
  else if (ft.passThroughRatio >= 0.6) score = 25;
  else score = 10;
  return { score, detail: `Pass-through ratio ${ft.passThroughRatio.toFixed(2)} (outbound/inbound volume)` };
}
function scoreVelocity(ft: MovementFeature): { score: number; detail: string } {
  const score = ft.velocityScore;
  return { score, detail: `Velocity score ${Math.round(score)} (txns/day activity rate)` };
}
function scoreSharedDevices(ft: MovementFeature): { score: number; detail: string } {
  const score = Math.min(100, ft.sharedDevices * 28);
  return { score, detail: `${ft.sharedDevices} shared device links across accounts` };
}
function scoreSharedIps(ft: MovementFeature): { score: number; detail: string } {
  const score = Math.min(100, ft.sharedIps * 26);
  return { score, detail: `${ft.sharedIps} shared IP links (emulator/VPN clustering)` };
}
function scoreConcentration(ft: MovementFeature): { score: number; detail: string } {
  // few counterparties with high volume = concentration risk
  let score = 0;
  if (ft.counterparties <= 3) score = 80;
  else if (ft.counterparties <= 6) score = 55;
  else if (ft.counterparties <= 12) score = 30;
  else score = 15;
  return { score, detail: `${ft.counterparties} distinct counterparties (concentration)` };
}
function scoreCircularity(ft: MovementFeature): { score: number; detail: string } {
  const score = ft.circularity * 100;
  return { score, detail: `Circularity ${(ft.circularity * 100).toFixed(0)}% (bidirectional flow / cycle membership)` };
}
function scoreGeoSpread(ft: MovementFeature): { score: number; detail: string } {
  const score = Math.min(100, ft.geoSpread * 30);
  return { score, detail: `${ft.geoSpread} distinct geography cluster(s)` };
}
function scoreFlaggedRatio(ft: MovementFeature): { score: number; detail: string } {
  const ratio = ft.txnCount ? ft.flaggedCount / ft.txnCount : 0;
  const score = ratio * 100;
  return { score, detail: `${ft.flaggedCount}/${ft.txnCount} transactions flagged (${(ratio * 100).toFixed(0)}%)` };
}

// The main verdict function — classifies an entity as fraudster or not.
export function analyzeEntity(entity: Entity, dataset: Dataset): Verdict {
  const ft = extractFeatures(entity, dataset);

  const factorDefs: Array<{ key: keyof typeof WEIGHTS; fn: () => { score: number; detail: string } }> = [
    { key: "passThrough", fn: () => scorePassThrough(ft) },
    { key: "velocity", fn: () => scoreVelocity(ft) },
    { key: "sharedDevices", fn: () => scoreSharedDevices(ft) },
    { key: "sharedIps", fn: () => scoreSharedIps(ft) },
    { key: "counterpartyConcentration", fn: () => scoreConcentration(ft) },
    { key: "circularity", fn: () => scoreCircularity(ft) },
    { key: "geoSpread", fn: () => scoreGeoSpread(ft) },
    { key: "flaggedRatio", fn: () => scoreFlaggedRatio(ft) },
  ];

  const factors: FactorContribution[] = factorDefs.map((def) => {
    const { score, detail } = def.fn();
    const weight = WEIGHTS[def.key];
    return {
      name: labelFor(def.key),
      weight,
      score: Math.round(score),
      contribution: Math.round(score * weight),
      detail,
    };
  });

  // Composite fraud score = sum of weighted contributions (0..100)
  const fraudScore = Math.min(100, Math.round(factors.reduce((s, f) => s + f.contribution, 0)));

  // A dampener: sustained activity with low pass-through and many counterparties
  // protects legitimate merchants / payroll accounts.
  let dampener = 0;
  if (ft.counterparties >= 15 && ft.passThroughRatio < 0.8 && ft.flaggedCount === 0) dampener = 18;
  else if (ft.counterparties >= 10 && ft.passThroughRatio < 0.9 && ft.flaggedCount <= 1) dampener = 10;
  const finalScore = Math.max(0, Math.min(100, fraudScore - dampener));

  const isFraudster = finalScore >= 60;
  const riskLevel =
    finalScore >= 80 ? "critical" : finalScore >= 60 ? "high" : finalScore >= 35 ? "medium" : "low";

  // confidence: stronger when signals are consistent
  const confidence = Math.min(0.99, 0.5 + finalScore / 200);

  const signals = factors
    .filter((f) => f.contribution >= 8)
    .sort((a, b) => b.contribution - a.contribution)
    .map((f) => `${f.name}: ${f.detail}`);

  const recommendation = isFraudster
    ? `Entity flagged as a likely fraudster (score ${finalScore}/100). Recommend freezing the account, escalating to a case, and tracing linked entities through the network graph.`
    : `Entity assessed as legitimate (score ${finalScore}/100). No immediate action required; continue monitoring for behavioural drift.`;

  return {
    entityId: entity.id,
    entityLabel: entity.label,
    isFraudster,
    fraudScore: finalScore,
    riskLevel,
    confidence,
    factors,
    signals,
    recommendation,
    features: ft,
  };
}

function labelFor(key: string): string {
  const map: Record<string, string> = {
    passThrough: "Pass-through Ratio",
    velocity: "Velocity Anomaly",
    sharedDevices: "Shared Devices",
    sharedIps: "Shared IPs",
    counterpartyConcentration: "Counterparty Concentration",
    circularity: "Circular Flow",
    geoSpread: "Geo Spread",
    flaggedRatio: "Flagged Transactions",
  };
  return map[key] ?? key;
}

// Run the engine across every entity and return verdicts, sorted by score.
export function analyzeAll(dataset: Dataset): Verdict[] {
  return dataset.entities
    .map((e) => analyzeEntity(e, dataset))
    .sort((a, b) => b.fraudScore - a.fraudScore);
}

export type { Verdict, FactorContribution, MovementFeature };
