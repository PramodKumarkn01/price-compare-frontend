import React from "react";
import type { PlatformConfig } from "../types";
import "tailwindcss";

interface Props {
  config: PlatformConfig;
  price: string;
  isCheapest: boolean;
  isLoading: boolean;
}

const PriceCard: React.FC<Props> = ({ config, price, isCheapest, isLoading }) => {
  const available = price && price !== "N/A";

  return (
    <div
      className={`relative overflow-hidden rounded-2xl p-5 transition-all duration-500
        ${isCheapest ? "ring-2 ring-emerald-400 scale-[1.02]" : "ring-1 ring-white/10"}
        ${config.bg}`}
    >
      {isCheapest && (
        <div className="absolute top-3 right-3 bg-emerald-400 text-emerald-950 text-[10px] font-black tracking-widest uppercase px-2 py-0.5 rounded-full">
          BEST DEAL
        </div>
      )}

      <div className="flex items-center gap-3 mb-4">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl ${config.border} border`}>
          {config.logo}
        </div>
        <div>
          <p className="font-bold text-white text-sm">{config.name}</p>
          <p className="text-xs text-white/40">{config.tagline}</p>
        </div>
      </div>

      <div className="mt-2">
        {isLoading ? (
          <div className="h-8 w-24 bg-white/10 rounded-lg animate-pulse" />
        ) : available ? (
          <div className={`text-3xl font-black ${isCheapest ? "text-emerald-300" : "text-white"}`}>
            {price}
          </div>
        ) : (
          <div className="text-sm text-white/30 italic">Unavailable</div>
        )}
      </div>
    </div>
  );
};

export default PriceCard;