"use client";
import { useState, useEffect, useRef, useCallback } from "react";

const RAILS = [
  { id: "fednow", name: "FedNow", region: "US", operator: "Federal Reserve", maxAmount: "$500,000", settlementTime: "<20s", availability: "24/7/365", launched: "Jul 2023", color: "#10B981", status: "operational", tps: 847, successRate: 99.94, avgLatency: 3.2, participants: 1040 },
  { id: "rtp", name: "RTP®", region: "US", operator: "The Clearing House", maxAmount: "$1,000,000", settlementTime: "<15s", availability: "24/7/365", launched: "Nov 2017", color: "#3B82F6", status: "operational", tps: 1253, successRate: 99.97, avgLatency: 2.8, participants: 680 },
  { id: "sepa-inst", name: "SEPA Instant", region: "EU", operator: "EBA Clearing / ECB", maxAmount: "€100,000", settlementTime: "<10s", availability: "24/7/365", launched: "Nov 2017", color: "#8B5CF6", status: "operational", tps: 2106, successRate: 99.91, avgLatency: 4.1, participants: 2340 },
  { id: "fps", name: "Faster Payments", region: "UK", operator: "Pay.UK", maxAmount: "£1,000,000", settlementTime: "<90s", availability: "24/7/365", launched: "May 2008", color: "#F59E0B", status: "degraded", tps: 956, successRate: 99.82, avgLatency: 6.7, participants: 420 },
];

const CURRENCIES = { fednow: "USD", rtp: "USD", "sepa-inst": "EUR", fps: "GBP" };
const SYMBOLS = { USD: "$", EUR: "€", GBP: "£" };

const STATUS_MAP = {
  initiated: { label: "Initiated", color: "#94A3B8", bg: "rgba(148,163,184,0.12)" },
  clearing: { label: "Clearing", color: "#F59E0B", bg: "rgba(245,158,11,0.12)" },
  settled: { label: "Settled", color: "#10B981", bg: "rgba(16,185,129,0.12)" },
  failed: { label: "Failed", color: "#EF4444", bg: "rgba(239,68,68,0.12)" },
  returned: { label: "Returned", color: "#EC4899", bg: "rgba(236,72,153,0.12)" },
};

const SENDER_BANKS = ["Chase", "Bank of America", "Wells Fargo", "Citi", "Goldman Sachs", "Deutsche Bank", "BNP Paribas", "HSBC", "Barclays", "Revolut", "N26", "Monzo", "Starling", "ING", "Rabobank", "Société Générale", "UniCredit", "Santander", "BBVA", "Lloyds"];
const RECEIVER_BANKS = ["Mercury", "Wise", "Stripe Treasury", "Column", "Cross River", "SVB", "Brex", "Ramp", "Square", "PayPal", "Checkout.com", "Adyen", "Clearbank", "Modulr", "Solarisbank", "Airwallex", "Nuvei", "Marqeta"];

function generateTxn(id) {
  const rail = RAILS[Math.floor(Math.random() * RAILS.length)];
  const currency = CURRENCIES[rail.id];
  const symbol = SYMBOLS[currency];
  const amount = (Math.random() * 49000 + 50).toFixed(2);
  const rand = Math.random();
  const status = rand < 0.55 ? "settled" : rand < 0.75 ? "clearing" : rand < 0.9 ? "initiated" : rand < 0.97 ? "failed" : "returned";
  const latency = status === "settled" ? (Math.random() * 12 + 1).toFixed(1) : status === "clearing" ? (Math.random() * 5 + 0.5).toFixed(1) : null;
  const now = new Date();
  const offset = Math.floor(Math.random() * 300);
  const timestamp = new Date(now.getTime() - offset * 1000);
  return {
    id: `TXN-${String(id).padStart(6, "0")}`,
    rail: rail.id,
    railName: rail.name,
    railColor: rail.color,
    amount: `${symbol}${parseFloat(amount).toLocaleString("en-US", { minimumFractionDigits: 2 })}`,
    rawAmount: parseFloat(amount),
    currency,
    status,
    latency: latency ? `${latency}s` : "—",
    sender: SENDER_BANKS[Math.floor(Math.random() * SENDER_BANKS.length)],
    receiver: RECEIVER_BANKS[Math.floor(Math.random() * RECEIVER_BANKS.length)],
    timestamp: timestamp.toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    reference: `REF${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
  };
}

function generateInitialTxns(count) {
  return Array.from({ length: count }, (_, i) => generateTxn(1000 + i)).reverse();
}

export default function PaymentsMonitor() {
  const [transactions, setTransactions] = useState(() => generateInitialTxns(40));
  const [activeTab, setActiveTab] = useState("live");
  const [selectedRail, setSelectedRail] = useState("all");
  const [selectedTxn, setSelectedTxn] = useState(null);
  const [isPaused, setIsPaused] = useState(false);
  const [txnCounter, setTxnCounter] = useState(1040);
  const [totalVolume, setTotalVolume] = useState(2847391.42);
  const [flashId, setFlashId] = useState(null);
  const feedRef = useRef(null);

  const addTransaction = useCallback(() => {
    if (isPaused) return;
    setTxnCounter(prev => prev + 1);
    const newTxn = generateTxn(txnCounter);
    setFlashId(newTxn.id);
    setTimeout(() => setFlashId(null), 800);
    setTransactions(prev => [newTxn, ...prev.slice(0, 99)]);
    setTotalVolume(prev => prev + newTxn.rawAmount);
  }, [isPaused, txnCounter]);

  useEffect(() => {
    const interval = setInterval(addTransaction, 1800 + Math.random() * 1200);
    return () => clearInterval(interval);
  }, [addTransaction]);

  const filteredTxns = selectedRail === "all" ? transactions : transactions.filter(t => t.rail === selectedRail);

  const settledCount = transactions.filter(t => t.status === "settled").length;
  const clearingCount = transactions.filter(t => t.status === "clearing").length;
  const failedCount = transactions.filter(t => t.status === "failed").length;
  const successRate = transactions.length > 0 ? (((transactions.length - failedCount) / transactions.length) * 100).toFixed(2) : "0.00";

  const railVolumes = RAILS.map(r => ({
    ...r,
    txnCount: transactions.filter(t => t.rail === r.id).length,
    volume: transactions.filter(t => t.rail === r.id).reduce((sum, t) => sum + t.rawAmount, 0),
  }));

  const tabs = [
    { id: "live", label: "Live Feed", icon: "◉" },
    { id: "rails", label: "Payment Rails", icon: "⫘" },
    { id: "settlement", label: "Settlement", icon: "⊶" },
  ];

  const fontLink = "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&family=Sora:wght@300;400;500;600;700;800&display=swap";

  return (
    <div style={{ fontFamily: "'Sora', sans-serif", background: "#050A12", color: "#CBD5E1", minHeight: "100vh", position: "relative", overflow: "hidden" }}>
      <link href={fontLink} rel="stylesheet" />
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-track { background: rgba(255,255,255,0.02); }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.08); border-radius: 3px; }
        .mono { font-family: 'IBM Plex Mono', monospace; }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
        @keyframes slideDown { from { opacity: 0; transform: translateY(-8px); max-height: 0; } to { opacity: 1; transform: translateY(0); max-height: 200px; } }
        @keyframes flash { 0% { background: rgba(16,185,129,0.15); } 100% { background: transparent; } }
        @keyframes scanline { 0% { transform: translateY(-100%); } 100% { transform: translateY(100vh); } }
        .scanline { position: absolute; top: 0; left: 0; right: 0; height: 2px; background: linear-gradient(90deg, transparent, rgba(16,185,129,0.06), transparent); animation: scanline 8s linear infinite; pointer-events: none; z-index: 0; }
        .grid-bg { position: absolute; top: 0; left: 0; right: 0; bottom: 0; background-image: linear-gradient(rgba(16,185,129,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(16,185,129,0.02) 1px, transparent 1px); background-size: 48px 48px; pointer-events: none; z-index: 0; }
        .card { background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.05); border-radius: 12px; }
        .card:hover { border-color: rgba(255,255,255,0.08); }
        .tab-btn { padding: 8px 16px; border: 1px solid transparent; border-radius: 8px; background: transparent; color: #64748B; cursor: pointer; font-family: inherit; font-size: 12px; font-weight: 600; transition: all 0.2s; display: flex; align-items: center; gap: 6px; }
        .tab-btn:hover { background: rgba(255,255,255,0.03); color: #94A3B8; }
        .tab-btn.active { background: rgba(16,185,129,0.08); border-color: rgba(16,185,129,0.2); color: #10B981; }
        .rail-filter { padding: 5px 12px; border: 1px solid rgba(255,255,255,0.06); border-radius: 6px; background: transparent; color: #64748B; cursor: pointer; font-family: 'IBM Plex Mono', monospace; font-size: 11px; font-weight: 500; transition: all 0.2s; }
        .rail-filter:hover { background: rgba(255,255,255,0.03); }
        .rail-filter.active { border-color: var(--rc); background: var(--rbg); color: var(--rc); }
        .txn-row { display: grid; grid-template-columns: 1.4fr 0.9fr 1fr 0.8fr 0.7fr 0.7fr 0.8fr; align-items: center; padding: 10px 14px; border-bottom: 1px solid rgba(255,255,255,0.03); transition: all 0.15s; cursor: pointer; font-size: 12px; gap: 6px; }
        .txn-row:hover { background: rgba(16,185,129,0.04); }
        .txn-flash { animation: flash 0.8s ease-out; }
        .status-dot { width: 7px; height: 7px; border-radius: 50%; display: inline-block; margin-right: 6px; }
        .pause-btn { padding: 6px 14px; border: 1px solid rgba(255,255,255,0.08); border-radius: 6px; background: transparent; color: #64748B; cursor: pointer; font-family: inherit; font-size: 11px; font-weight: 600; transition: all 0.2s; }
        .pause-btn:hover { background: rgba(255,255,255,0.04); color: #94A3B8; }
        .pause-btn.paused { border-color: rgba(239,68,68,0.3); color: #EF4444; background: rgba(239,68,68,0.06); }
        .rail-card { padding: 20px; border-radius: 14px; border: 1px solid rgba(255,255,255,0.05); background: rgba(255,255,255,0.02); transition: all 0.3s; cursor: default; }
        .rail-card:hover { border-color: var(--rc); transform: translateY(-2px); box-shadow: 0 8px 32px rgba(0,0,0,0.3); }
        .settlement-bar { height: 32px; border-radius: 6px; display: flex; overflow: hidden; gap: 2px; }
        .settlement-segment { transition: width 1s cubic-bezier(0.4,0,0.2,1); display: flex; align-items: center; justify-content: center; font-family: 'IBM Plex Mono', monospace; font-size: 10px; font-weight: 600; color: rgba(255,255,255,0.8); min-width: 0; }
      `}</style>

      <div className="grid-bg" />
      <div className="scanline" />

      {/* Header */}
      <div style={{ position: "relative", zIndex: 1, padding: "24px 28px 0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: "linear-gradient(135deg, #10B981, #059669)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, color: "#fff", fontWeight: 800 }}>⚡</div>
              <span className="mono" style={{ fontSize: 10, color: "#475569", letterSpacing: 2.5, textTransform: "uppercase" }}>Real-Time Payments Monitor</span>
            </div>
            <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: -0.5, lineHeight: 1.2 }}>
              <span style={{ color: "#10B981" }}>Instant Payment</span>{" "}
              <span style={{ color: "#F1F5F9" }}>Network Operations</span>
            </h1>
            <p className="mono" style={{ color: "#475569", fontSize: 11, marginTop: 4 }}>FedNow · RTP · SEPA Instant · Faster Payments</p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button className={`pause-btn ${isPaused ? "paused" : ""}`} onClick={() => setIsPaused(!isPaused)}>
              {isPaused ? "⏸ PAUSED" : "◉ LIVE"}
            </button>
            <div className="mono" style={{ fontSize: 10, color: "#334155", textAlign: "right", lineHeight: 1.5 }}>
              {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}<br/>
              {transactions.length} txns loaded
            </div>
          </div>
        </div>

        {/* KPI Strip */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 10, margin: "16px 0" }}>
          {[
            { label: "Total Volume", value: `$${(totalVolume / 1000000).toFixed(2)}M`, color: "#10B981" },
            { label: "Success Rate", value: `${successRate}%`, color: parseFloat(successRate) > 99.5 ? "#10B981" : "#F59E0B" },
            { label: "Settled", value: settledCount, color: "#10B981" },
            { label: "Clearing", value: clearingCount, color: "#F59E0B" },
            { label: "Failed", value: failedCount, color: "#EF4444" },
          ].map((m, i) => (
            <div key={i} className="card" style={{ padding: "12px 14px", animation: `fadeUp 0.3s ease ${i * 0.05}s both` }}>
              <div className="mono" style={{ fontSize: 10, color: "#475569", letterSpacing: 0.5, marginBottom: 4 }}>{m.label}</div>
              <div className="mono" style={{ fontSize: 20, fontWeight: 700, color: m.color, lineHeight: 1 }}>{m.value}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: 4, marginTop: 8 }}>
          {tabs.map(t => (
            <button key={t.id} className={`tab-btn ${activeTab === t.id ? "active" : ""}`} onClick={() => setActiveTab(t.id)}>
              <span style={{ fontSize: 13 }}>{t.icon}</span> {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div style={{ position: "relative", zIndex: 1, padding: "16px 28px 40px" }}>
        {/* LIVE FEED TAB */}
        {activeTab === "live" && (
          <div style={{ animation: "fadeUp 0.3s ease" }}>
            {/* Rail Filters */}
            <div style={{ display: "flex", gap: 6, marginBottom: 12, alignItems: "center" }}>
              <span className="mono" style={{ fontSize: 10, color: "#475569", marginRight: 4 }}>RAIL:</span>
              {[{ id: "all", name: "All", color: "#94A3B8" }, ...RAILS].map(r => (
                <button key={r.id} className={`rail-filter ${selectedRail === r.id ? "active" : ""}`}
                  onClick={() => setSelectedRail(r.id)}
                  style={{ "--rc": r.color, "--rbg": `${r.color}10` }}>
                  {r.name}
                </button>
              ))}
              <div style={{ flex: 1 }} />
              <span className="mono" style={{ fontSize: 10, color: "#334155" }}>{filteredTxns.length} transactions</span>
            </div>

            {/* Transaction Table */}
            <div className="card" style={{ overflow: "hidden" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1.4fr 0.9fr 1fr 0.8fr 0.7fr 0.7fr 0.8fr", padding: "10px 14px", background: "rgba(255,255,255,0.02)", borderBottom: "1px solid rgba(255,255,255,0.05)", gap: 6 }}>
                {["Transaction ID", "Rail", "Amount", "Sender → Receiver", "Status", "Latency", "Time"].map(h => (
                  <span key={h} className="mono" style={{ fontSize: 10, fontWeight: 600, color: "#475569", textTransform: "uppercase", letterSpacing: 0.5 }}>{h}</span>
                ))}
              </div>
              <div ref={feedRef} style={{ maxHeight: 440, overflowY: "auto" }}>
                {filteredTxns.map(txn => (
                  <div key={txn.id}>
                    <div className={`txn-row ${flashId === txn.id ? "txn-flash" : ""}`}
                      onClick={() => setSelectedTxn(selectedTxn === txn.id ? null : txn.id)}
                      style={{ background: selectedTxn === txn.id ? "rgba(16,185,129,0.04)" : undefined }}>
                      <span className="mono" style={{ color: "#94A3B8", fontSize: 11 }}>{txn.id}</span>
                      <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ width: 6, height: 6, borderRadius: "50%", background: txn.railColor, flexShrink: 0 }} />
                        <span className="mono" style={{ fontSize: 11, color: txn.railColor }}>{txn.railName}</span>
                      </span>
                      <span className="mono" style={{ fontSize: 12, fontWeight: 600, color: "#E2E8F0" }}>{txn.amount}</span>
                      <span style={{ fontSize: 11, color: "#64748B", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{txn.sender} → {txn.receiver}</span>
                      <span style={{ display: "flex", alignItems: "center" }}>
                        <span className="status-dot" style={{ background: STATUS_MAP[txn.status]?.color }} />
                        <span className="mono" style={{ fontSize: 10, color: STATUS_MAP[txn.status]?.color }}>{STATUS_MAP[txn.status]?.label}</span>
                      </span>
                      <span className="mono" style={{ fontSize: 11, color: txn.latency !== "—" ? "#10B981" : "#334155" }}>{txn.latency}</span>
                      <span className="mono" style={{ fontSize: 10, color: "#475569" }}>{txn.timestamp}</span>
                    </div>
                    {selectedTxn === txn.id && (
                      <div style={{ padding: "12px 14px 14px", background: "rgba(16,185,129,0.02)", borderBottom: "1px solid rgba(255,255,255,0.04)", animation: "slideDown 0.3s ease" }}>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 10 }}>
                          {[
                            { label: "Reference", value: txn.reference },
                            { label: "Currency", value: txn.currency },
                            { label: "Sender Bank", value: txn.sender },
                            { label: "Receiver Bank", value: txn.receiver },
                            { label: "Settlement", value: txn.status === "settled" ? `Completed in ${txn.latency}` : txn.status === "clearing" ? "In progress" : txn.status === "failed" ? "Failed — retry eligible" : "Pending" },
                          ].map((d, i) => (
                            <div key={i} style={{ padding: 10, borderRadius: 8, background: "rgba(255,255,255,0.02)" }}>
                              <div className="mono" style={{ fontSize: 9, color: "#475569", textTransform: "uppercase", letterSpacing: 0.5 }}>{d.label}</div>
                              <div className="mono" style={{ fontSize: 11, color: "#CBD5E1", marginTop: 3 }}>{d.value}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* PAYMENT RAILS TAB */}
        {activeTab === "rails" && (
          <div style={{ animation: "fadeUp 0.3s ease" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 14 }}>
              {RAILS.map((r, i) => {
                const rv = railVolumes.find(v => v.id === r.id);
                return (
                  <div key={r.id} className="rail-card" style={{ "--rc": r.color, animation: `fadeUp 0.3s ease ${i * 0.08}s both` }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                          <span style={{ width: 10, height: 10, borderRadius: "50%", background: r.color, display: "inline-block" }} />
                          <span style={{ fontSize: 18, fontWeight: 800, color: "#F1F5F9" }}>{r.name}</span>
                          <span className="mono" style={{ fontSize: 10, padding: "2px 8px", borderRadius: 4, background: r.status === "operational" ? "rgba(16,185,129,0.1)" : "rgba(245,158,11,0.1)", color: r.status === "operational" ? "#10B981" : "#F59E0B", fontWeight: 600, textTransform: "uppercase" }}>
                            {r.status}
                          </span>
                        </div>
                        <div className="mono" style={{ fontSize: 11, color: "#475569" }}>{r.operator} · {r.region}</div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div className="mono" style={{ fontSize: 10, color: "#475569" }}>Launched</div>
                        <div className="mono" style={{ fontSize: 12, color: "#94A3B8" }}>{r.launched}</div>
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 14 }}>
                      {[
                        { label: "Max Amount", value: r.maxAmount },
                        { label: "Settlement", value: r.settlementTime },
                        { label: "Availability", value: r.availability },
                        { label: "Participants", value: r.participants.toLocaleString() },
                      ].map((s, j) => (
                        <div key={j} style={{ padding: 10, borderRadius: 8, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.03)" }}>
                          <div className="mono" style={{ fontSize: 9, color: "#475569", textTransform: "uppercase", letterSpacing: 0.5 }}>{s.label}</div>
                          <div className="mono" style={{ fontSize: 12, color: r.color, fontWeight: 600, marginTop: 3 }}>{s.value}</div>
                        </div>
                      ))}
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
                      {[
                        { label: "TPS", value: r.tps.toLocaleString() },
                        { label: "Success Rate", value: `${r.successRate}%` },
                        { label: "Avg Latency", value: `${r.avgLatency}s` },
                        { label: "Session Txns", value: rv?.txnCount || 0 },
                      ].map((s, j) => (
                        <div key={j} style={{ padding: 10, borderRadius: 8, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.03)" }}>
                          <div className="mono" style={{ fontSize: 9, color: "#475569", textTransform: "uppercase", letterSpacing: 0.5 }}>{s.label}</div>
                          <div className="mono" style={{ fontSize: 13, color: "#E2E8F0", fontWeight: 700, marginTop: 3 }}>{s.value}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Rail Comparison */}
            <div className="card" style={{ marginTop: 16, overflow: "hidden" }}>
              <div style={{ padding: "12px 16px", background: "rgba(255,255,255,0.02)", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: "#CBD5E1" }}>Rail Comparison</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1.5fr repeat(4, 1fr)", padding: "10px 16px", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                <span className="mono" style={{ fontSize: 10, color: "#475569", fontWeight: 600 }}>ATTRIBUTE</span>
                {RAILS.map(r => <span key={r.id} className="mono" style={{ fontSize: 10, color: r.color, fontWeight: 600, textAlign: "center" }}>{r.name}</span>)}
              </div>
              {[
                { attr: "Region", values: RAILS.map(r => r.region) },
                { attr: "Max Amount", values: RAILS.map(r => r.maxAmount) },
                { attr: "Settlement Time", values: RAILS.map(r => r.settlementTime) },
                { attr: "Availability", values: RAILS.map(r => r.availability) },
                { attr: "Launched", values: RAILS.map(r => r.launched) },
                { attr: "Participants", values: RAILS.map(r => r.participants.toLocaleString()) },
                { attr: "Network Status", values: RAILS.map(r => r.status) },
              ].map((row, i) => (
                <div key={i} style={{ display: "grid", gridTemplateColumns: "1.5fr repeat(4, 1fr)", padding: "8px 16px", borderBottom: "1px solid rgba(255,255,255,0.02)" }}>
                  <span className="mono" style={{ fontSize: 11, color: "#64748B" }}>{row.attr}</span>
                  {row.values.map((v, j) => (
                    <span key={j} className="mono" style={{ fontSize: 11, color: v === "degraded" ? "#F59E0B" : v === "operational" ? "#10B981" : "#94A3B8", textAlign: "center" }}>{v}</span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SETTLEMENT TAB */}
        {activeTab === "settlement" && (
          <div style={{ animation: "fadeUp 0.3s ease" }}>
            {/* Settlement Pipeline */}
            <div className="card" style={{ padding: 20, marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <span style={{ fontSize: 14, fontWeight: 700, color: "#CBD5E1" }}>Settlement Pipeline</span>
                <span className="mono" style={{ fontSize: 10, color: "#475569" }}>{transactions.length} total transactions</span>
              </div>

              <div className="settlement-bar">
                {[
                  { status: "settled", count: settledCount },
                  { status: "clearing", count: clearingCount },
                  { status: "initiated", count: transactions.filter(t => t.status === "initiated").length },
                  { status: "failed", count: failedCount },
                  { status: "returned", count: transactions.filter(t => t.status === "returned").length },
                ].filter(s => s.count > 0).map(s => (
                  <div key={s.status} className="settlement-segment"
                    style={{ width: `${(s.count / transactions.length) * 100}%`, background: STATUS_MAP[s.status]?.color + "30", borderLeft: `3px solid ${STATUS_MAP[s.status]?.color}` }}>
                    {s.count > 2 && <span style={{ color: STATUS_MAP[s.status]?.color }}>{s.count}</span>}
                  </div>
                ))}
              </div>

              <div style={{ display: "flex", gap: 16, marginTop: 12 }}>
                {Object.entries(STATUS_MAP).map(([key, val]) => {
                  const count = transactions.filter(t => t.status === key).length;
                  return (
                    <div key={key} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ width: 8, height: 8, borderRadius: 2, background: val.color }} />
                      <span className="mono" style={{ fontSize: 10, color: "#64748B" }}>{val.label}: {count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Settlement by Rail */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 14 }}>
              {RAILS.map((r, i) => {
                const railTxns = transactions.filter(t => t.rail === r.id);
                const rSettled = railTxns.filter(t => t.status === "settled").length;
                const rClearing = railTxns.filter(t => t.status === "clearing").length;
                const rFailed = railTxns.filter(t => t.status === "failed").length;
                const rRate = railTxns.length > 0 ? (((railTxns.length - rFailed) / railTxns.length) * 100).toFixed(1) : "0.0";
                const rVolume = railTxns.reduce((sum, t) => sum + t.rawAmount, 0);
                return (
                  <div key={r.id} className="card" style={{ padding: 18, animation: `fadeUp 0.3s ease ${i * 0.08}s both` }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ width: 8, height: 8, borderRadius: "50%", background: r.color }} />
                        <span style={{ fontSize: 14, fontWeight: 700, color: "#F1F5F9" }}>{r.name}</span>
                      </div>
                      <span className="mono" style={{ fontSize: 10, color: "#475569" }}>{railTxns.length} txns</span>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
                      {[
                        { label: "Settled", value: rSettled, color: "#10B981" },
                        { label: "Clearing", value: rClearing, color: "#F59E0B" },
                        { label: "Failed", value: rFailed, color: "#EF4444" },
                        { label: "Success", value: `${rRate}%`, color: parseFloat(rRate) > 99 ? "#10B981" : "#F59E0B" },
                      ].map((s, j) => (
                        <div key={j} style={{ padding: 8, borderRadius: 6, background: "rgba(255,255,255,0.02)", textAlign: "center" }}>
                          <div className="mono" style={{ fontSize: 9, color: "#475569", textTransform: "uppercase" }}>{s.label}</div>
                          <div className="mono" style={{ fontSize: 14, fontWeight: 700, color: s.color, marginTop: 2 }}>{s.value}</div>
                        </div>
                      ))}
                    </div>

                    {railTxns.length > 0 && (
                      <div style={{ marginTop: 10, height: 6, borderRadius: 3, background: "rgba(255,255,255,0.03)", overflow: "hidden", display: "flex" }}>
                        <div style={{ width: `${(rSettled/railTxns.length)*100}%`, background: "#10B981", transition: "width 0.8s ease" }} />
                        <div style={{ width: `${(rClearing/railTxns.length)*100}%`, background: "#F59E0B", transition: "width 0.8s ease" }} />
                        <div style={{ width: `${(rFailed/railTxns.length)*100}%`, background: "#EF4444", transition: "width 0.8s ease" }} />
                      </div>
                    )}

                    <div className="mono" style={{ fontSize: 10, color: "#475569", marginTop: 8, textAlign: "right" }}>
                      Volume: {SYMBOLS[CURRENCIES[r.id]]}{rVolume.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Settlement Flow Diagram */}
            <div className="card" style={{ padding: 20, marginTop: 16 }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: "#CBD5E1", marginBottom: 16, display: "block" }}>Settlement Lifecycle</span>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 0 }}>
                {[
                  { stage: "Payment Initiated", desc: "Payer submits instruction", icon: "📤", color: "#94A3B8" },
                  { stage: "Validation", desc: "Rails validates format, funds, limits", icon: "🔍", color: "#3B82F6" },
                  { stage: "Clearing", desc: "Debit payer, credit receiver in real-time", icon: "⚡", color: "#F59E0B" },
                  { stage: "Settlement", desc: "Final & irrevocable transfer of funds", icon: "✅", color: "#10B981" },
                  { stage: "Confirmation", desc: "Both parties notified — funds available", icon: "📨", color: "#8B5CF6" },
                ].map((s, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center" }}>
                    <div style={{ textAlign: "center", padding: "16px 14px", borderRadius: 12, border: `1px solid ${s.color}20`, background: `${s.color}08`, minWidth: 130, transition: "all 0.2s" }}>
                      <div style={{ fontSize: 24, marginBottom: 6 }}>{s.icon}</div>
                      <div style={{ fontSize: 12, fontWeight: 700, color: s.color, marginBottom: 3 }}>{s.stage}</div>
                      <div className="mono" style={{ fontSize: 9, color: "#475569", lineHeight: 1.4 }}>{s.desc}</div>
                    </div>
                    {i < 4 && (
                      <div style={{ width: 32, height: 1, background: `linear-gradient(90deg, ${s.color}40, transparent)`, margin: "0 2px" }} />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

