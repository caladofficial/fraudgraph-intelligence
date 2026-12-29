// FraudGraph Intelligence — synthetic demo dataset generator.
// All data is synthetic. A seeded PRNG keeps the dataset stable across loads.
import type {
  Dataset,
  Entity,
  EntityType,
  Relation,
  RelationType,
  Transaction,
  Alert,
  Case,
  RiskAssessment,
  RiskLevel,
  ModelMetric,
} from "../lib/types";
import { riskLevel } from "../lib/format";

// ---- deterministic PRNG (mulberry32) ----
function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20260129);
const pick = <T>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)];
const range = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));

// ---- helpers to build stable ids ----
const ids = {
  person: Array.from({ length: 36 }, (_, i) => `p_${(i + 1).toString(36)}`),
  bank: Array.from({ length: 8 }, (_, i) => `bk_${i}`),
  wallet: Array.from({ length: 36 }, (_, i) => `w_${(i + 1).toString(36)}`),
  merchant: Array.from({ length: 10 }, (_, i) => `m_${i}`),
  exchange: ["ex_okx", "ex_binance", "ex_coinbase", "ex_kraken"],
  phone: Array.from({ length: 30 }, (_, i) => `ph_${(i + 1).toString(36)}`),
  email: Array.from({ length: 26 }, (_, i) => `e_${(i + 1).toString(36)}`),
  device: Array.from({ length: 18 }, (_, i) => `dev_${(i + 1).toString(36)}`),
  ip: Array.from({ length: 18 }, (_, i) => `ip_${(i + 1).toString(36)}`),
  company: Array.from({ length: 10 }, (_, i) => `co_${i}`),
};

const FIRST = ["Aarav", "Bhavna", "Chirag", "Deeksha", "Eshaan", "Fatima", "Gaurav", "Hana", "Ishaan", "Jia", "Kavya", "Liam", "Mia", "Nikil", "Omar", "Priya", "Ravi", "Sneha", "Tarun", "Usha", "Vikram", "Wei", "Yara", "Zaina"];
const LAST = ["Sharma", "Patel", "Singh", "Shah", "Kumar", "Iyer", "Nair", "Gupta", "Khan", "Ali", "Verma", "Reddy", "Malhotra", "Bose", "Carter", "Nguyen", "Costa", "Dube", "Rao", "Mehta"];
const COUNTRIES = ["IN", "US", "AE", "SG", "GB", "DE", "VN"];
const BANKS = ["Reserve Bank", "Global Trust", "Nexus Bank", "Apex Financial", "Summit Savings", "Harbor Credit", "Pioneer Union", "Vertex Bank"];
const MERCHANTS = ["Crimson Retail", "BlueCart Commerce", "Nova Electronics", "EverGlow Market", "Pinnacle Goods", "Harvest Supply", "Lumen Trade", "Atlas Outfitters", "Quantum Parts", "Summit Deals"];
const COMPANIES = ["Orbit Holdings", "Meridian Partners", "Cirrus Logistics", "Vantage Ventures", "Sterling Capital", "Pacific Shipping", "Brightside Media", "Helix Trading", "Northwind Foods", "Cobalt Dynamics"];
const CHANNELS = ["UPI", "NEFT", "IMPS", "SWIFT", "RTGS", "Card"];

function name(i: number): string {
  return `${FIRST[i % FIRST.length]} ${LAST[(i * 7 + 3) % LAST.length]}`;
}

// ---- build entities ----
const entities: Entity[] = [];
let idx = 0;

function addEntity(
  id: string,
  label: string,
  type: EntityType,
  riskScore: number,
  opts: Partial<Entity> = {}
) {
  entities.push({
    id,
    label,
    type,
    riskScore,
    riskLevel: riskLevel(riskScore),
    status: opts.status ?? (riskScore >= 60 ? "flagged" : "active"),
    country: opts.country ?? pick(COUNTRIES),
    owner: opts.owner ?? name(idx),
    createdAt: `2025-${String(range(1, 12)).padStart(2, "0")}-${String(range(1, 28)).padStart(2, "0")}`,
    note: opts.note,
  });
  idx++;
}

// Criminal ring members (high risk) — a coherent mule network
const ringMembers = ids.person.slice(0, 16);
ringMembers.forEach((id, i) => {
  addEntity(id, name(i), "person", range(72, 99), {
    status: i % 4 === 0 ? "frozen" : "flagged",
    note: i < 4 ? "Frozen by SOC — pending freeze appeal" : "Part of suspected layering ring",
  });
});
// Their wallets
const ringWallets = ids.wallet.slice(0, 16);
ringWallets.forEach((id, i) => {
  addEntity(id, `${ringMembers[i]} Wallet`, "wallet", range(70, 95), { status: "flagged" });
});
// Suspect device farms & IPs shared by the ring
ids.device.slice(0, 8).forEach((id, i) =>
  addEntity(id, `Device ${i + 1}`, "device", range(70, 92), { status: "flagged", note: "Shared across multiple ring accounts" })
);
ids.ip.slice(0, 8).forEach((id, i) =>
  addEntity(id, `IP ${id.replace("ip_", "203.0.113.")}`, "ip", range(60, 88), { status: "flagged" })
);

// Legitimate users / merchants / banks
ids.person.slice(16, 36).forEach((id, i) =>
  addEntity(id, name(i + 40), "person", range(2, 22), { status: "active" })
);
ids.wallet.slice(16, 36).forEach((id, i) =>
  addEntity(id, `Legit Wallet ${i + 1}`, "wallet", range(3, 18), { status: "active" })
);
ids.merchant.forEach((id, i) =>
  addEntity(id, MERCHANTS[i], "merchant", range(8, 30), { status: "active" })
);
ids.bank.forEach((id, i) => addEntity(id, BANKS[i], "bank", range(4, 14), { status: "active" }));
ids.exchange.forEach((id, i) =>
  addEntity(id, ["OKX", "Binance", "Coinbase", "Kraken"][i], "exchange", range(15, 40), { status: "active" })
);
ids.company.forEach((id, i) => addEntity(id, COMPANIES[i], "company", range(10, 35), { status: "active" }));
// some phones/emails as identity anchors
ids.phone.slice(0, 12).forEach((id, i) => addEntity(id, `+${range(1, 9)}${range(1000000000, 9999999999)}`, "phone", range(range(10, 50), 90), { status: "flagged" }));
ids.email.slice(0, 12).forEach((id, i) => addEntity(id, `${FIRST[i].toLowerCase()}.${LAST[i].toLowerCase()}@mail.example`, "email", range(range(10, 50), 90), { status: "flagged" }));

// ---- build relations (graph edges) ----
const relations: Relation[] = [];
let rcount = 0;
const R = (source: string, target: string, type: RelationType, weight: number, extra: Partial<Relation> = {}) => {
  relations.push({ id: `r_${rcount++}`, source, target, type, weight, ...extra });
};

// ring members own wallets
ringMembers.forEach((p, i) => R(p, ringWallets[i], "owns", 2));
// ring money flows: member -> member (layering) in a hub pattern
const ringHub = ringMembers[0];
for (let i = 1; i < ringMembers.length; i++) {
  R(ringHub, ringMembers[i], "transaction", range(3, 9), { amount: range(800, 9000), count: range(4, 12) });
  R(ringMembers[i], ringHub, "transaction", range(2, 7), { amount: range(600, 7000), count: range(2, 9) });
}
// shared device / ip among ring members
ringMembers.slice(0, 6).forEach((p, i) => {
  R(p, ids.device[i], "same_device", 6);
  R(p, ids.ip[i], "same_ip", 5);
});
// ring connects to exchanges & merchants (cash-out)
ringMembers.slice(0, 8).forEach((p) => {
  R(ringWallets[ringMembers.indexOf(p)] ?? p, ids.exchange[0], "transaction", range(4, 9), { amount: range(1000, 12000), count: range(3, 10) });
  R(p, pick(ids.merchant), "transaction", range(2, 6), { amount: range(400, 5000), count: range(2, 8) });
});
// identity anchors: member registered to phone/email
ringMembers.slice(0, 12).forEach((p, i) => {
  R(p, ids.phone[i], "registered_to", 3);
  R(p, ids.email[i], "registered_to", 3);
});

// legitimate users connect to their wallets + banks
for (let i = 0; i < 20; i++) {
  const p = ids.person[16 + i];
  const w = ids.wallet[16 + i];
  R(p, w, "owns", 1);
  R(w, ids.bank[i % ids.bank.length], "transaction", 1, { amount: range(200, 2000), count: 1 });
}
// merchants connect to banks
ids.merchant.forEach((m, i) => R(m, ids.bank[i % ids.bank.length], "transaction", 2, { amount: range(500, 4000), count: range(3, 15) }));
// companies employ persons
ids.company.forEach((c, i) => R(c, ids.person[16 + i], "employment", 1));
// some legit person <-> merchant transactions
for (let i = 0; i < 30; i++) {
  R(pick(ids.person.slice(16)), pick(ids.merchant), "transaction", 1, { amount: range(100, 1500) });
}

// ---- build transactions ----
const transactions: Transaction[] = [];
let tcount = 0;
const T = (from: string, to: string, amount: number, flagged: boolean, channel: string, daysAgo: number) => {
  transactions.push({
    id: `t_${tcount++}`,
    from,
    to,
    amount,
    currency: "USD",
    timestamp: new Date(Date.now() - daysAgo * 86400000).toISOString(),
    flagged,
    channel,
  });
};

// fraud-flagged transactions across the ring
for (let i = 0; i < 40; i++) {
  const a = pick(ringMembers);
  let b = pick(ringMembers);
  while (b === a) b = pick(ringMembers);
  T(a, b, range(900, 9500), true, pick(["UPI", "IMPS", "NEFT", "SWIFT"]), range(0, 30));
}
// ring -> exchange / merchant cash-out
ringMembers.slice(0, 10).forEach((a) => {
  T(a, ids.exchange[0], range(1200, 14000), true, "SWIFT", range(0, 25));
  T(a, pick(ids.merchant), range(300, 4500), false, pick(["Card", "UPI"]), range(0, 20));
});
// legitimate transactions
for (let i = 0; i < 120; i++) {
  T(pick(ids.person.slice(16)), pick(ids.merchant), range(80, 2200), false, pick(["UPI", "Card", "IMPS", "NEFT"]), range(0, 60));
  T(pick(ids.person.slice(16)), pick(ids.wallet.slice(16)), range(200, 1800), false, "UPI", range(0, 45));
}

// ---- build alerts ----
const ALERT_TYPES = [
  "Layering · Tier-1 Mule",
  "Smurfing",
  "Circular Transfer",
  "Dormant Reactivation",
  "Mule Recruitment Cluster",
  "Cash-out Point",
  "Velocity Spike",
  "Structuring",
];
const SIGNALS = [
  "Inbound spike inconsistent with account age",
  "Rapid pass-through with minimal retention",
  "Many near-equal sub-threshold transfers",
  "Time-ordered value-preserving cycle",
  "Shared KYC device / address",
  "High withdrawal-to-inflow ratio",
  "Concentrated counterparties",
  "Cross-border SWIFT burst",
];
const alertStatuses: Alert["status"][] = ["new", "investigating", "resolved", "dismissed"];
const assigned = ["A. Mehta", "R. Reddy", "S. Nair", "K. Khan", "V. Verma", "Unassigned"];

const alerts: Alert[] = [];
ringMembers.slice(0, 14).forEach((p, i) => {
  alerts.push({
    id: `al_${i}`,
    title: `${ALERT_TYPES[i % ALERT_TYPES.length]} detected on ${name(i)}`,
    severity: i % 5 === 0 ? "critical" : i % 3 === 0 ? "high" : "medium",
    status: alertStatuses[i % 4],
    score: range(72, 99),
    type: ALERT_TYPES[i % ALERT_TYPES.length],
    entityId: p,
    transactionId: transactions[i]?.id,
    description: `Automated detection flagged ${name(i)} (${p}) for ${ALERT_TYPES[i % ALERT_TYPES.length]} activity. ${pick(SIGNALS)}. Recommend triage against linked entities.`,
    createdAt: new Date(Date.now() - range(0, 20) * 86400000).toISOString(),
    assignedTo: assigned[i % assigned.length],
    signals: [pick(SIGNALS), pick(SIGNALS)].filter((v, idx, a) => a.indexOf(v) === idx),
  });
});
// a few low-severity alerts on legit entities
ids.person.slice(16, 22).forEach((p, i) => {
  alerts.push({
    id: `al_l${i}`,
    title: `Velocity Spike — ${name(i + 40)}`,
    severity: "low",
    status: "new",
    score: range(30, 45),
    type: "Velocity Spike",
    entityId: p,
    description: `Moderate velocity increase on ${name(i + 40)}. Below auto-escalation threshold.`,
    createdAt: new Date(Date.now() - range(1, 8) * 86400000).toISOString(),
    assignedTo: "Unassigned",
    signals: ["Volume velocity above user baseline"],
  });
});

// ---- build cases ----
const CASE_TITLES = [
  "Money-mule ring triage — layered transfers",
  "Circular wash cycle investigation",
  "Smurfing cluster — sub-threshold burst",
  "Cash-out point at offshore exchange",
  "Shared-device recruitment cluster",
  "Structuring across UPI rails",
];
const caseStatuses: Case["status"][] = ["open", "investigating", "closed"];
const casePriorities: Case["priority"][] = ["p1", "p2", "p3"];
const cases: Case[] = [];
CASE_TITLES.forEach((title, i) => {
  const a = alerts[i] ?? alerts[0];
  const sev: Alert["severity"] = a?.severity ?? "high";
  cases.push({
    id: `cs_${i}`,
    title,
    status: caseStatuses[i % 3],
    severity: sev,
    priority: casePriorities[i % 3],
    createdAt: new Date(Date.now() - range(1, 30) * 86400000).toISOString(),
    createdBy: assigned[i % (assigned.length - 1)],
    alertId: a?.id,
    entityId: a?.entityId,
    assignedTo: a?.assignedTo,
    summary: `Opened for ${title}. Scope includes linked accounts, shared identifiers and transaction timeline of the implicated entities.`,
    timeline: [
      { at: new Date(Date.now() - range(2, 30) * 86400000).toISOString(), text: "Case created from alert." },
      { at: new Date(Date.now() - range(1, 20) * 86400000).toISOString(), text: `Assigned to ${assigned[i % (assigned.length - 1)]}.` },
      { at: new Date(Date.now() - range(0, 10) * 86400000).toISOString(), text: pick(["Graph trace completed.", "Entities frozen.", "Transaction data imported.", "Risk assessment generated."]) },
    ],
  });
});

// ---- build risk assessments ----
const risk: RiskAssessment[] = [];
ringMembers.slice(0, 16).concat(ids.person.slice(16, 20)).forEach((p, i) => {
  const base = p.startsWith("p_") && ringMembers.includes(p) ? range(72, 99) : range(20, 45);
  const total = base;
  const factors = [
    { name: "Network centrality", contribution: Math.round(total * 0.25) },
    { name: "Velocity anomaly", contribution: Math.round(total * 0.2) },
    { name: "Shared identifiers", contribution: Math.round(total * 0.2) },
    { name: "Pass-through ratio", contribution: Math.round(total * 0.2) },
    { name: "Counterparty concentration", contribution: Math.round(total * 0.15) },
  ];
  risk.push({
    id: `ra_${i}`,
    entityId: p,
    score: total,
    model: "Calibrated Ensemble v3",
    status: base >= 60 ? "completed" : "completed",
    createdAt: new Date(Date.now() - range(0, 15) * 86400000).toISOString(),
    factors,
  });
});

// ---- build model metrics ----
const models: ModelMetric[] = [
  { name: "Calibrated Ensemble", rocAuc: 0.97, precision: 0.94, recall: 0.92, f1: 0.93 },
  { name: "GraphSAGE", rocAuc: 0.91, precision: 0.89, recall: 0.87, f1: 0.88 },
  { name: "XGBoost", rocAuc: 0.95, precision: 0.93, recall: 0.88, f1: 0.9 },
  { name: "Isolation Forest", rocAuc: 0.88, precision: 0.81, recall: 0.9, f1: 0.85 },
];

export const demoDataset: Dataset = {
  entities,
  relations,
  transactions,
  alerts,
  cases,
  risk,
  models,
  generatedAt: new Date().toISOString(),
};
