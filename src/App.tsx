import { useState, useRef, useCallback, useEffect } from "react";
import axios from "axios";
import PriceCard from "./components/PriceCard";
import type { PriceData, PlatformConfig } from "./types";

const API_BASE = "https://api.laukika.com";
const AUTO_REFRESH = 30;

/* ---------------- PLATFORMS ---------------- */
const PLATFORMS: PlatformConfig[] = [
  {
    name: "Amazon",
    bg: "bg-gradient-to-br from-orange-950/60 to-slate-900/80",
    border: "border-orange-500/30",
    logo: "📦",
    tagline: "amazon.in",
  },
  {
    name: "Flipkart",
    bg: "bg-gradient-to-br from-blue-950/60 to-slate-900/80",
    border: "border-blue-500/30",
    logo: "🛒",
    tagline: "flipkart.com",
  },
  {
    name: "Blinkit",
    bg: "bg-gradient-to-br from-yellow-950/60 to-slate-900/80",
    border: "border-yellow-500/30",
    logo: "⚡",
    tagline: "blinkit.com",
  },
  {
    name: "Zepto",
    bg: "bg-gradient-to-br from-blue-950/60 to-slate-900/80",
    border: "border-blue-500/30",
    logo: "🛒",
    tagline: "zepto.com",
  },
];

/* ---------------- HISTORY TYPE ---------------- */
type HistoryItem = {
  query: string;
  time: string;
  data: PriceData;
};

export default function App() {
  const [query, setQuery] = useState("");
  const [data, setData] = useState<PriceData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(AUTO_REFRESH);
  const [lastQuery, setLastQuery] = useState("");

  const [history, setHistory] = useState<HistoryItem[]>([]);

  const refreshRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  /* ---------------- LOAD HISTORY ---------------- */
  useEffect(() => {
    const stored = localStorage.getItem("price_history");
    if (stored) setHistory(JSON.parse(stored));
  }, []);

  /* ---------------- SAVE HISTORY ---------------- */
  const saveHistory = (q: string, res: PriceData) => {
    const newItem: HistoryItem = {
      query: q,
      time: new Date().toISOString(),
      data: res,
    };

    const updated = [newItem, ...history].slice(0, 30);

    setHistory(updated);
    localStorage.setItem("price_history", JSON.stringify(updated));
  };

  /* ---------------- FETCH PRICES ---------------- */
  const fetchPrices = useCallback(async (q: string) => {
    if (!q.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const res = await axios.get<PriceData>(`${API_BASE}/compare`, {
        params: { q },
        timeout: 35000,
      });

      setData(res.data);
      setLastQuery(q);

      saveHistory(q, res.data);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError("Failed to fetch prices");
      }
    } finally {
      setLoading(false);
    }
  }, [history]);

  /* ---------------- AUTO REFRESH ---------------- */
  const startAutoRefresh = useCallback((q: string) => {
    if (refreshRef.current) clearInterval(refreshRef.current);
    if (countdownRef.current) clearInterval(countdownRef.current);

    setCountdown(AUTO_REFRESH);

    countdownRef.current = setInterval(() => {
      setCountdown((p) => (p <= 1 ? AUTO_REFRESH : p - 1));
    }, 1000);

    refreshRef.current = setInterval(() => {
      fetchPrices(q);
    }, AUTO_REFRESH * 1000);
  }, [fetchPrices]);

  useEffect(() => {
    return () => {
      if (refreshRef.current) clearInterval(refreshRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, []);

  /* ---------------- SEARCH ---------------- */
  const handleSearch = async () => {
    if (!query.trim()) return;

    await fetchPrices(query);
    startAutoRefresh(query);
  };

  const handleSuggestion = (s: string) => {
    setQuery(s);
    fetchPrices(s);
    startAutoRefresh(s);
  };

  /* ---------------- CLEAR HISTORY ---------------- */
  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem("price_history");
  };

  /* ---------------- CSV DOWNLOAD ---------------- */
  const downloadCSV = () => {
    if (!history.length) return;

    const rows = [
      [
        "Product",
        "Time",
        "Amazon",
        "Flipkart",
        "Blinkit",
        "Zepto",
        "Cheapest",
      ],
      ...history.map((h) => [
        h.query,
        new Date(h.time).toLocaleString(),
        h.data.Amazon,
        h.data.Flipkart,
        h.data.Blinkit,
        h.data.Zepto,
        h.data.cheapest,
      ]),
    ];

    const csv = rows.map((r) => r.join(",")).join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "price-history.csv";
    a.click();
  };

  const cheapestPrice =
    data?.cheapest && data[data.cheapest as keyof PriceData];

  return (
    <div className="min-h-screen bg-[#080c14] text-white">
      <div className="relative z-10 max-w-2xl mx-auto px-4 py-12">

        {/* HEADER (UNCHANGED) */}
        <h1 className="text-5xl font-black mb-2">
          Price Compare
        </h1>

        {/* SEARCH (UNCHANGED) */}
        <div className="flex gap-3 mb-4">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            placeholder="Search for a product…"
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm"
          />

          <button
            onClick={handleSearch}
            disabled={loading || !query.trim()}
            className="px-5 py-3 bg-gradient-to-r from-violet-600 to-cyan-600 rounded-xl text-sm font-semibold"
          >
            {loading ? "Fetching…" : "Compare →"}
          </button>
        </div>

        {/* RESULTS */}
        {data && (
          <div className="space-y-4">

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {PLATFORMS.map((p) => (
                <PriceCard
                  key={p.name}
                  config={p}
                  price={data[p.name]}
                  isCheapest={data.cheapest === p.name}
                  isLoading={loading}
                />
              ))}
            </div>

            <div className="p-4 bg-emerald-900/20 border border-emerald-500/20 rounded-xl">
              <p className="text-sm text-emerald-300">
                Best: {data.cheapest} ({cheapestPrice})
              </p>
            </div>
          </div>
        )}

        {/* HISTORY + DOWNLOAD (NEW BUT SAME STYLE) */}
        {history.length > 0 && (
          <div className="mt-8">

            <div className="flex gap-2 mb-3">
              <button
                onClick={downloadCSV}
                className="px-3 py-1 text-xs bg-white/10 rounded"
              >
                Download CSV
              </button>

              <button
                onClick={clearHistory}
                className="px-3 py-1 text-xs bg-red-500/20 text-red-300 rounded"
              >
                Clear
              </button>
            </div>

            <div className="space-y-2">
              {history.map((h, i) => (
                <div key={i} className="p-3 bg-white/5 rounded text-sm">
                  <div className="flex justify-between text-xs text-white/40">
                    <span>{h.query}</span>
                    <span>{new Date(h.time).toLocaleTimeString()}</span>
                  </div>

                  <div className="text-xs text-white/60 mt-1">
                    Amazon: {h.data.Amazon} | Flipkart: {h.data.Flipkart} | Blinkit: {h.data.Blinkit} | Zepto: {h.data.Zepto}
                  </div>

                  <div className="text-xs text-green-400 mt-1">
                    Cheapest: {h.data.cheapest}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}