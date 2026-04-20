import { useState, useRef, useCallback, useEffect } from "react";
import axios from "axios";
import PriceCard from "./components/PriceCard";
import type { PriceData, PlatformConfig } from "./types";


const API_BASE = "http://localhost:5000";
const AUTO_REFRESH = 30;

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
    tagline: "Zepto.com",
  },
  {
    name: "amazonFresh",
    bg: "bg-gradient-to-br from-yellow-950/60 to-slate-900/80",
    border: "border-yellow-500/30",
    logo: "⚡",
    tagline: "amazonfresh.com",
  },
];

const SUGGESTIONS = [
  "Amul Milk 500ml",
  "Maggi Noodles",
  "Tropicana Juice",
  "Lay's Chips",
  "Dettol Soap",
  "Colgate Toothpaste",
  "Parle-G Biscuits",
  "Surf Excel",
];

export default function App() {
  const [query, setQuery] = useState("");
  const [data, setData] = useState<PriceData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(AUTO_REFRESH);
  const [lastQuery, setLastQuery] = useState("");

 const refreshRef = useRef<ReturnType<typeof setInterval> | null>(null);
const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // 🔥 Fetch Prices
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
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.code === "ERR_NETWORK") {
          setError("Backend not running on port 5000");
        } else if (err.response?.status === 500) {
          setError("Server error while fetching prices");
        } else {
          setError("Failed to fetch prices");
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // 🔥 Auto Refresh Setup
  const startAutoRefresh = useCallback(
    (q: string) => {
      if (refreshRef.current) clearInterval(refreshRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);

      setCountdown(AUTO_REFRESH);

      countdownRef.current = setInterval(() => {
        setCountdown((p) => (p <= 1 ? AUTO_REFRESH : p - 1));
      }, 1000);

      refreshRef.current = setInterval(() => {
        fetchPrices(q);
      }, AUTO_REFRESH * 1000);
    },
    [fetchPrices]
  );

  // 🔥 Cleanup on unmount
  useEffect(() => {
    return () => {
      if (refreshRef.current) clearInterval(refreshRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, []);

  // 🔍 Search
  const handleSearch = async () => {
    if (!query.trim()) return;
    if (query === lastQuery && data) return;

    await fetchPrices(query);
    startAutoRefresh(query);
  };

  // 💡 Suggestion Click
  const handleSuggestion = (s: string) => {
    setQuery(s);
    fetchPrices(s);
    startAutoRefresh(s);
  };

  const cheapestPrice =
    data?.cheapest &&
    data[data.cheapest as "Amazon" | "Flipkart" | "Blinkit"];

  return (
    <div className="min-h-screen bg-[#080c14] text-white">
      {/* Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-violet-600/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-cyan-600/10 rounded-full blur-[120px]" />
      </div>

      <div className="relative z-10 max-w-2xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-4 py-1.5 text-xs text-white/50 mb-5 uppercase tracking-widest">
            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
            Live Price Tracker
          </div>

          <h1 className="text-5xl font-black mb-2">
            Price{" "}
            <span className="bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent">
              Compare
            </span>
          </h1>

          <p className="text-white/40 text-sm">
            Real-time prices across Amazon, Flipkart & Blinkit
          </p>
        </div>

        {/* Search */}
        <div className="flex gap-3 mb-4">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            placeholder="Search for a product…"
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm placeholder-white/25 focus:outline-none focus:border-violet-500/50"
          />

          <button
            onClick={handleSearch}
            disabled={loading || !query.trim()}
            className="px-5 py-3 bg-gradient-to-r from-violet-600 to-cyan-600 rounded-xl text-sm font-semibold disabled:opacity-40"
          >
            {loading ? "Fetching…" : "Compare →"}
          </button>
        </div>

        {/* Suggestions */}
        {!data && !loading && (
          <div className="mb-8">
            <p className="text-xs text-white/30 mb-2 uppercase">Popular</p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => handleSuggestion(s)}
                  className="px-3 py-1 bg-white/5 rounded-full text-xs hover:bg-white/10"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mb-6 p-3 bg-red-900/30 border border-red-500/30 rounded-xl text-sm">
            ⚠ {error}
          </div>
        )}

        {/* Loading */}
        {loading && !data && (
          <div className="text-center py-12 text-white/30">
            <p className="text-3xl mb-3">🔍</p>
            <p>Fetching live prices…</p>
          </div>
        )}

        {/* Results */}
        {data && (
          <div className="space-y-4">
            <div className="flex justify-between text-xs text-white/30">
              <span>
                Results for "{lastQuery}"{" "}
                {data.fromCache && "(cached)"}
              </span>
              <span>
                Updated{" "}
                {new Date(data.timestamp).toLocaleTimeString("en-IN")} ·{" "}
                {countdown}s
              </span>
            </div>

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

            {data.cheapest && (
              <div className="p-4 bg-emerald-900/20 border border-emerald-500/20 rounded-xl">
                <p className="text-sm text-emerald-300 font-semibold">
                  Best deal on {data.cheapest}
                </p>
                <p className="text-xs text-emerald-400">
                  Price: {cheapestPrice}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}