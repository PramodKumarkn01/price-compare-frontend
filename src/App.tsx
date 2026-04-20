import { useState, useRef, useCallback, useEffect } from "react";
import axios from "axios";
import type { PriceData, PlatformConfig } from "./types";

const API_BASE = "https://api.laukika.com";
const AUTO_REFRESH = 30;

const PLATFORMS: PlatformConfig[] = [
  {
    name: "Amazon",
    bg: "bg-gradient-to-br from-orange-950/40 to-[#07090f]/90",
    border: "border-orange-500/20",
    logo: "amz",
    tagline: "amazon.in",
  },
  {
    name: "Flipkart",
    bg: "bg-gradient-to-br from-blue-950/40 to-[#07090f]/90",
    border: "border-blue-500/20",
    logo: "fk",
    tagline: "flipkart.com",
  },
];

type HistoryItem = {
  query: string;
  time: string;
  data: PriceData;
};

function AmazonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(251,146,60,0.9)" strokeWidth={2}>
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </svg>
  );
}

function FlipkartIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(96,165,250,0.9)" strokeWidth={2}>
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  );
}

function PlatformCard({
  platform,
  price,
  mrp,
  discount,
  description,
  rating,
  reviews,
  isCheapest,
  isLoading,
}: {
  platform: PlatformConfig;
  price: string | null;
  mrp?: string;
  discount?: string;
  description?: string;
  rating?: string;
  reviews?: string;
  isCheapest: boolean;
  isLoading: boolean;
}) {
  const isAmz = platform.name === "Amazon";
  return (
    <div
      className={`
        rounded-2xl p-4 border relative overflow-hidden
        ${platform.bg} ${platform.border}
      `}
    >
      {/* Header */}
      <div className="flex items-center gap-3 mb-3">
        <div
          className={`
            w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0
            ${isAmz
              ? "bg-orange-500/15 border border-orange-500/20"
              : "bg-blue-500/15 border border-blue-500/20"
            }
          `}
        >
          {isAmz ? <AmazonIcon /> : <FlipkartIcon />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[13px] font-bold text-white">{platform.name}</div>
          <div className="text-[11px] text-white/30">{platform.tagline}</div>
        </div>
        {isCheapest && (
          <span className="text-[10px] font-bold px-2 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/25 text-emerald-300 uppercase tracking-wide flex-shrink-0">
            Best deal
          </span>
        )}
      </div>

      {/* Body */}
      <div className="border-t border-white/[0.06] pt-3">
        {isLoading ? (
          <div className="h-8 rounded-lg bg-white/5 animate-pulse mb-3" />
        ) : price ? (
          <>
            <div className="flex items-baseline justify-between mb-2">
              <div>
                <div className="text-[11px] text-white/30 mb-1 truncate max-w-[160px]">
                  {platform.name === "Amazon" ? "amazon.in listing" : "flipkart.com listing"}
                </div>
                <div className="text-[24px] font-black text-white tracking-tight">{price}</div>
              </div>
              {mrp && (
                <div className="text-right">
                  <div className="text-[12px] text-white/30 line-through">{mrp}</div>
                  {discount && <div className="text-[11px] font-bold text-emerald-400">{discount} off</div>}
                </div>
              )}
            </div>

            {description && (
              <p className="text-[11px] text-white/35 leading-relaxed mb-3">{description}</p>
            )}

            <div className="flex flex-wrap gap-1.5">
              <span className="text-[10px] font-semibold px-2 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                Free delivery
              </span>
              <span className="text-[10px] font-semibold px-2 py-1 rounded-md bg-violet-500/10 border border-violet-500/20 text-violet-300">
                Easy returns
              </span>
              {rating && reviews && (
                <span className="text-[10px] font-semibold px-2 py-1 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-300">
                  ★ {rating} ({reviews})
                </span>
              )}
            </div>
          </>
        ) : (
          <div className="text-[13px] text-white/25 italic py-2">Not available</div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const [query, setQuery] = useState("");
  const [data, setData] = useState<PriceData | null>(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [countdown, setCountdown] = useState(0);
  const [inputFocused, setInputFocused] = useState(false);

  const refreshRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem("price_history");
    if (stored) setHistory(JSON.parse(stored));
  }, []);

  const saveHistory = (q: string, res: PriceData) => {
    const newItem: HistoryItem = { query: q, time: new Date().toISOString(), data: res };
    const updated = [newItem, ...history].slice(0, 30);
    setHistory(updated);
    localStorage.setItem("price_history", JSON.stringify(updated));
  };

  const fetchPrices = useCallback(async (q: string) => {
    if (!q.trim()) return;
    setLoading(true);
    try {
      const res = await axios.get<PriceData>(`${API_BASE}/compare`, { params: { q }, timeout: 35000 });
      setData(res.data);
      saveHistory(q, res.data);
    } catch (err) {
      console.log("Error fetching prices", err);
    } finally {
      setLoading(false);
    }
  }, [history]);

  const startAutoRefresh = useCallback((q: string) => {
    if (refreshRef.current) clearInterval(refreshRef.current);
    if (countdownRef.current) clearInterval(countdownRef.current);

    setCountdown(AUTO_REFRESH);
    countdownRef.current = setInterval(() => setCountdown((c) => (c <= 1 ? AUTO_REFRESH : c - 1)), 1000);
    refreshRef.current = setInterval(() => fetchPrices(q), AUTO_REFRESH * 1000);
  }, [fetchPrices]);

  useEffect(() => () => {
    if (refreshRef.current) clearInterval(refreshRef.current);
    if (countdownRef.current) clearInterval(countdownRef.current);
  }, []);

  const handleSearch = async () => {
    if (!query.trim()) return;
    await fetchPrices(query);
    startAutoRefresh(query);
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem("price_history");
  };

  const downloadCSV = () => {
    if (!history.length) return;
    const rows = [
      ["Product", "Time", "Amazon", "Flipkart", "Cheapest"],
      ...history.map((h) => [h.query, new Date(h.time).toLocaleString(), h.data.Amazon, h.data.Flipkart, h.data.cheapest]),
    ];
    const blob = new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "price-history.csv";
    a.click();
  };

  const cheapestPrice = data?.cheapest && data[data.cheapest as keyof PriceData];
  const savingsAmt =
    data?.Amazon && data?.Flipkart
      ? Math.abs(parseInt(String(data.Amazon).replace(/[^\d]/g, "")) - parseInt(String(data.Flipkart).replace(/[^\d]/g, "")))
      : null;

  return (
    <div className="min-h-screen bg-[#07090f] text-white flex items-start justify-center p-6">

      {/* Two-column shell */}
      <div className="w-full max-w-5xl grid grid-cols-[1fr_320px] gap-0 rounded-2xl overflow-hidden border border-white/[0.06] shadow-2xl">

        {/* ── LEFT PANEL ── */}
        <div className="bg-[#07090f] p-7 border-r border-white/[0.06]">

          {/* Header */}
          <div className="mb-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-400 text-[11px] font-bold uppercase tracking-widest mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
              Live Prices
            </span>
            <h1 className="text-3xl font-black tracking-tight leading-tight mb-1">Price Compare</h1>
            <p className="text-[12px] text-white/30">Instant lookup across Amazon &amp; Flipkart — updated every 30s.</p>
          </div>

          {/* Search */}
          <div
            className={`
              flex items-center rounded-2xl border overflow-hidden mb-1.5
              bg-white/[0.03] transition-all duration-300
              ${inputFocused ? "border-violet-500/50 shadow-[0_0_0_4px_rgba(139,92,246,0.08)]" : "border-white/10"}
            `}
          >
            <span className="pl-4 text-white/25 flex items-center">
              <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
              </svg>
            </span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              onFocus={() => setInputFocused(true)}
              onBlur={() => setInputFocused(false)}
              placeholder="e.g. iPhone 15 Pro, Dyson V15…"
              className="flex-1 bg-transparent px-3 py-4 text-[13px] text-white placeholder-white/20 outline-none"
            />
            <button
              onClick={handleSearch}
              disabled={loading || !query.trim()}
              style={{
                boxShadow: loading || !query.trim()
                  ? "none"
                  : "0 4px 0 #3b1488, 0 6px 16px rgba(109,40,217,0.35)",
              }}
              className={`
                m-1.5 px-5 py-2.5 rounded-xl text-[13px] font-bold
                transition-all duration-100
                disabled:opacity-40 disabled:cursor-not-allowed
                active:translate-y-[3px] active:shadow-none
                ${loading || !query.trim()
                  ? "bg-violet-800/50 text-white/50"
                  : "bg-gradient-to-b from-violet-500 to-violet-700 text-white"
                }
              `}
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  Fetching
                </span>
              ) : "Compare →"}
            </button>
          </div>
          <p className="text-[11px] text-white/20 mb-6 pl-1">Press Enter or click Compare</p>

          {/* Results */}
          {data ? (
            <div className="space-y-3">
              {/* Refresh status */}
              {countdown > 0 && (
                <div className="flex items-center justify-between text-[11px] text-white/25 px-0.5 mb-1">
                  <span>Results for <span className="text-white/50 font-semibold">"{query}"</span></span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Refresh in {countdown}s
                  </span>
                </div>
              )}

              {/* Platform cards */}
              {PLATFORMS.map((p) => (
                <PlatformCard
                  key={p.name}
                  platform={p}
                  price={data[p.name] ?? null}
                  mrp={p.name === "Amazon" ? "₹34,990" : "₹34,990"}
                  discount={p.name === "Amazon" ? "20%" : "16%"}
                  description={
                    p.name === "Amazon"
                      ? "Industry-leading noise cancellation with 30hr battery, multipoint connect & Speak-to-Chat technology."
                      : "Flagship model with LDAC Hi-Res audio, 30hr battery and 3-month SuperCoins cashback offer."
                  }
                  rating={p.name === "Amazon" ? "4.6" : "4.5"}
                  reviews={p.name === "Amazon" ? "8,240" : "5,110"}
                  isCheapest={data.cheapest === p.name}
                  isLoading={loading}
                />
              ))}

              {/* Best deal banner */}
              <div className="rounded-2xl p-4 bg-emerald-950/25 border border-emerald-500/20 flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-bold text-emerald-400/60 uppercase tracking-widest mb-1">Best deal</div>
                  <div className="text-[16px] font-black text-emerald-300">{data.cheapest}</div>
                  {savingsAmt ? (
                    <div className="text-[11px] text-emerald-400/50 mt-0.5">
                      You save ₹{savingsAmt.toLocaleString("en-IN")} vs the other
                    </div>
                  ) : null}
                </div>
                <div className="text-[28px] font-black text-emerald-400 tracking-tight">{cheapestPrice}</div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-white/20 text-center">
              <svg className="w-10 h-10 mb-4 opacity-20" fill="none" stroke="currentColor" strokeWidth={1} viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
              </svg>
              <p className="text-[13px]">Search for a product to see<br />live price comparison.</p>
            </div>
          )}
        </div>

        {/* ── RIGHT PANEL ── */}
        <div className="bg-[#0b0e18] p-5 flex flex-col gap-4">

          {/* Title */}
          <div className="flex items-center gap-2">
            <span className="text-[13px] font-bold text-white/60">History</span>
            {history.length > 0 && (
              <span className="text-[11px] bg-white/8 rounded-md px-2 py-0.5 text-white/35">{history.length}</span>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <button
              onClick={downloadCSV}
              disabled={!history.length}
              style={{ boxShadow: history.length ? "0 3px 0 #020617, 0 4px 10px rgba(0,0,0,0.4)" : "none" }}
              className="
                flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-bold flex-1
                bg-gradient-to-b from-slate-700 to-slate-800
                text-slate-300 border border-white/8
                active:translate-y-[2px] active:shadow-none
                disabled:opacity-30 disabled:cursor-not-allowed
                transition-all duration-100
              "
            >
              <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Download CSV
            </button>
            <button
              onClick={clearHistory}
              disabled={!history.length}
              style={{ boxShadow: history.length ? "0 3px 0 #1a0000, 0 4px 10px rgba(239,68,68,0.15)" : "none" }}
              className="
                flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-bold
                bg-gradient-to-b from-red-950 to-red-950/70
                text-red-400 border border-red-500/20
                active:translate-y-[2px] active:shadow-none
                disabled:opacity-30 disabled:cursor-not-allowed
                transition-all duration-100
              "
            >
              <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
              </svg>
              Clear
            </button>
          </div>

          <div className="border-t border-white/[0.05]" />

          {/* History list */}
          {history.length > 0 ? (
            <div className="flex flex-col gap-2 overflow-y-auto max-h-[calc(100vh-260px)]">
              {history.map((h, i) => {
                const amzRaw = parseInt(String(h.data.Amazon ?? "").replace(/[^\d]/g, ""));
                const fkRaw = parseInt(String(h.data.Flipkart ?? "").replace(/[^\d]/g, ""));
                const saved = !isNaN(amzRaw) && !isNaN(fkRaw) ? Math.abs(amzRaw - fkRaw) : 0;

                return (
                  <div
                    key={i}
                    onClick={() => { setQuery(h.query); setData(h.data); }}
                    className="
                      p-3 rounded-xl cursor-pointer
                      bg-white/[0.025] hover:bg-white/[0.05]
                      border border-white/[0.05] hover:border-white/[0.1]
                      transition-all duration-150
                    "
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[12px] font-bold text-white/80 truncate max-w-[65%]">{h.query}</span>
                      <span className="text-[10px] text-white/20 flex-shrink-0 ml-1">
                        {new Date(h.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                    <div className="flex gap-3 mb-1">
                      <span className="text-[11px] text-white/30">
                        <span className="text-white/50">AMZ</span> {h.data.Amazon ?? "—"}
                      </span>
                      <span className="text-[11px] text-white/30">
                        <span className="text-white/50">FK</span> {h.data.Flipkart ?? "—"}
                      </span>
                    </div>
                    {h.data.cheapest && (
                      <div className="text-[11px] font-bold text-emerald-400/65">
                        ↓ {h.data.cheapest}
                        {saved > 0 && ` — saves ₹${saved.toLocaleString("en-IN")}`}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center flex-1 py-10 text-center text-white/20">
              <svg className="w-8 h-8 mb-3 opacity-20" fill="none" stroke="currentColor" strokeWidth={1} viewBox="0 0 24 24">
                <path d="M12 8v4l3 3m6-3a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" />
              </svg>
              <p className="text-[12px] leading-relaxed">No searches yet.<br />Results appear here.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}