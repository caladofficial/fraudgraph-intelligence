#!/usr/bin/env python3
"""Seed the FraudGraph Supabase project with a realistic synthetic fraud dataset.
Uses the service-role key. Creates an org, entities, transactions, alerts,
risk assessments and cases — all properly linked by UUIDs so the live app
(which maps metadata + top-level columns) renders them correctly."""
import urllib.request, urllib.error, json, ssl, time, random, os

KEY = os.environ.get("SUPABASE_SERVICE_KEY", "")
if not KEY:
    raise SystemExit("Set SUPABASE_SERVICE_KEY env var (server-side only). Do not hardcode secrets.")
BASE = "https://your-project.supabase.co/rest/v1"
CTX = ssl.create_default_context(); CTX.check_hostname=False; CTX.verify_mode=ssl.CERT_NONE

random.seed(20260129)

def req(method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(f"{BASE}{path}", data=data, method=method,
        headers={"apikey": KEY, "Authorization": f"Bearer {KEY}",
                 "Content-Type": "application/json", "Prefer": "return=representation"})
    try:
        resp = urllib.request.urlopen(r, timeout=15, context=CTX)
        return json.loads(resp.read())
    except urllib.error.HTTPError as e:
        err = json.loads(e.read())
        raise RuntimeError(f"{method} {path}: {err.get('message','')}")

# ---------- 1. Organization (reuse existing / create idempotently) ----------
orgs = req("GET", "/organizations?select=id&slug=eq.fraudgraph-soc")
if orgs:
    ORG = orgs[0]["id"]
    print(f"[1] Reusing existing organization: {ORG}")
else:
    org = req("POST", "/organizations", {"name":"FraudGraph SOC","slug":"fraudgraph-soc","status":"active"})
    ORG = org[0]["id"]
    print(f"[1] Organization created: {ORG}")

# Clean any leftover child rows for this org (idempotent re-run)
for tbl in ["risk_assessments","cases","alerts","transactions","entities"]:
    rows = req("GET", f"/{tbl}?select=id&organization_id=eq.{ORG}&limit=1000")
    if rows:
        ids = [r["id"] for r in rows]
        id_filter = ",".join(ids)
        req("DELETE", f"/{tbl}?id=in.({id_filter})")
        print(f"    cleaned {len(ids)} rows from {tbl}")

FIRST = ["Aarav","Bhavna","Chirag","Deeksha","Eshaan","Fatima","Gaurav","Hana","Ishaan","Jia",
         "Kavya","Liam","Mia","Nikil","Omar","Priya","Ravi","Sneha","Tarun","Usha","Vikram","Wei","Yara","Zaina"]
LAST = ["Sharma","Patel","Singh","Shah","Kumar","Iyer","Nair","Gupta","Khan","Ali","Verma","Reddy","Malhotra","Bose"]

# ---------- 2. Entities ----------
# Fraud ring: 12 high-risk accounts/wallets/devices + 18 legitimate
entities = []   # list of dicts with id, label, type, riskScore, riskLevel, status, country
ring_size = 12

for i in range(ring_size):
    name = f"{FIRST[i]} {LAST[i]}"
    et = "account" if i % 2 == 0 else "wallet"
    meta = {"label": name, "type": et, "risk_score": random.randint(72,99),
            "risk_level": "critical" if i < 4 else "high",
            "status": "frozen" if i < 4 else "flagged",
            "country": "IN", "owner": "SOC", "note": "Part of suspected mule ring"}
    e = req("POST", "/entities", {"organization_id":ORG, "entity_type":et,
        "external_ref_token":f"ent-ring-{i}", "metadata":meta})
    entities.append({"id":e[0]["id"], **meta})

# shared devices / ips for the ring
for i in range(6):
    meta = {"label":f"Device-{i+1}","type":"device","risk_score":random.randint(70,90),
            "risk_level":"high","status":"flagged","country":"IN","owner":"SOC","note":"Shared across ring accounts"}
    e = req("POST", "/entities", {"organization_id":ORG, "entity_type":"device",
        "external_ref_token":f"ent-dev-{i}", "metadata":meta})
    entities.append({"id":e[0]["id"], **meta})

# legitimate accounts
for i in range(18):
    name = f"{FIRST[(i+5)%len(FIRST)]} {LAST[(i*7+3)%len(LAST)]}"
    et = "account" if i % 2 == 0 else "merchant"
    score = random.randint(2,22)
    meta = {"label":name,"type":et,"risk_score":score,"risk_level":"low",
            "status":"active","country":random.choice(["IN","US","AE","SG"]),
            "owner":"Auto","note":None}
    e = req("POST", "/entities", {"organization_id":ORG, "entity_type":et,
        "external_ref_token":f"ent-legit-{i}", "metadata":meta})
    entities.append({"id":e[0]["id"], **meta})

# an exchange (cash-out point)
meta = {"label":"Offshore Exchange","type":"merchant","risk_score":85,"risk_level":"critical",
        "status":"flagged","country":"AE","owner":"SOC","note":"Cash-out point"}
e = req("POST", "/entities", {"organization_id":ORG, "entity_type":"merchant",
    "external_ref_token":"ent-exchange", "metadata":meta})
entities.append({"id":e[0]["id"], **meta})

print(f"[2] Entities created: {len(entities)}")

# ---------- 3. Transactions ----------
ring_entities = [e for e in entities if e["risk_score"] >= 60]
legit_entities = [e for e in entities if e["risk_score"] < 60]
txn_types = ["transfer","upi","swift","neft","imps","payment","card"]
transactions = []
txn_counter = 0

def make_txn(from_e, to_e, amount, flagged, channel, ts):
    global txn_counter
    txn_counter += 1
    meta = {"from_id": from_e["id"], "to_id": to_e["id"], "amount": amount,
            "flagged": flagged, "channel": channel, "timestamp": ts}
    t = req("POST", "/transactions", {
        "organization_id": ORG, "external_transaction_id": f"ext-txn-{txn_counter}",
        "amount_minor": amount * 100, "transaction_type": channel.lower() if channel.lower() in txn_types else "transfer",
        "event_time": ts, "status": "completed" if not flagged else "completed",
        "currency": "USD", "metadata": meta})
    transactions.append({"id": t[0]["id"], "meta": meta, "flagged": flagged})
    return t[0]["id"]

# ring layering transactions (flagged)
for _ in range(30):
    a = random.choice(ring_entities); b = random.choice(ring_entities)
    while b["id"] == a["id"]: b = random.choice(ring_entities)
    ts = f"2026-12-{random.randint(1,25):02d}T{random.randint(0,23):02d}:00:00Z"
    make_txn(a, b, random.randint(900,9500), True, random.choice(["UPI","IMPS","NEFT","SWIFT"]), ts)

# ring -> exchange cash-out (flagged)
for a in ring_entities[:8]:
    ts = f"2026-12-{random.randint(1,25):02d}T{random.randint(0,23):02d}:00:00Z"
    make_txn(a, entities[-1], random.randint(1200,14000), True, "SWIFT", ts)

# legitimate transactions (not flagged)
for _ in range(40):
    a = random.choice(legit_entities); b = random.choice(legit_entities + [entities[-1]])
    while b["id"] == a["id"]: b = random.choice(legit_entities)
    ts = f"2026-12-{random.randint(1,25):02d}T{random.randint(0,23):02d}:00:00Z"
    make_txn(a, b, random.randint(80,2200), False, random.choice(["UPI","Card","IMPS","NEFT"]), ts)

print(f"[3] Transactions created: {len(transactions)} ({sum(1 for t in transactions if t['flagged'])} flagged)")

# ---------- 4. Alerts (link to flagged transactions) ----------
flagged_txns = [t for t in transactions if t["flagged"]]
alert_types_desc = ["Layering - Tier-1 Mule","Smurfing","Circular Transfer","Cash-out Point","Velocity Spike","Structuring"]
dedup = 0
alerts = []
for i, t in enumerate(flagged_txns[:14]):
    dedup += 1
    sev = "critical" if i % 5 == 0 else "high" if i % 3 == 0 else "medium"
    status = "open" if i % 2 == 0 else "escalated" if i % 4 == 0 else "resolved"
    a = req("POST", "/alerts", {
        "organization_id": ORG, "transaction_id": t["id"],
        "dedup_key": f"alert-{dedup}-{int(time.time()*1000)}",
        "status": status, "severity": sev})
    alerts.append({"id": a[0]["id"], "txn_id": t["id"], "severity": sev, "status": status})
print(f"[4] Alerts created: {len(alerts)}")

# ---------- 5. Risk assessments (link to flagged transactions) ----------
for i, t in enumerate(flagged_txns[:12]):
    score = t["meta"].get("amount", 1000) // 100
    req("POST", "/risk_assessments", {
        "organization_id": ORG, "transaction_id": t["id"],
        "status": "pending", "score": max(30, min(99, score))})
print(f"[5] Risk assessments created: 12")

# ---------- 6. Cases (link to alerts/transactions) ----------
case_titles = ["Money-mule ring triage","Circular wash cycle investigation","Smurfing cluster burst",
               "Cash-out point investigation","Shared-device recruitment cluster","Structuring across UPI"]
for i, al in enumerate(alerts[:6]):
    cs = "critical" if al["severity"] == "critical" else "high"
    req("POST", "/cases", {
        "organization_id": ORG, "title": case_titles[i % len(case_titles)],
        "status": "open" if i % 2 == 0 else "closed",
        "severity": cs, "transaction_id": al["txn_id"], "alert_id": al["id"]})
print(f"[6] Cases created: 6")

print("\n=== SEED COMPLETE ===")
print(f"Organization : {ORG}")
print(f"Entities     : {len(entities)}")
print(f"Transactions : {len(transactions)}")
print(f"Alerts       : {len(alerts)}")
print(f"Risk assess. : 12")
print(f"Cases        : 6")
