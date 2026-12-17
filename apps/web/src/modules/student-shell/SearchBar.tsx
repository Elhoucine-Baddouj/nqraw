import { useState } from "react";
import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useHomeSearch } from "./useHomeSearch";

export function SearchBar({ className }: { className?: string }) {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const results = useHomeSearch(query);
  const showResults = focused && query.trim().length > 0;

  return (
    <div className={`relative ${className ?? ""}`}>
      <div className="relative">
        <Search className="pointer-events-none absolute inset-y-0 left-3 my-auto h-4 w-4 text-white/40" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          placeholder={t("search.placeholder")}
          className="w-full rounded-xl border border-white/[0.08] bg-[#0b111c] py-2.5 pl-10 pr-3 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-accent-gold/35 focus:ring-2 focus:ring-accent-gold/20"
        />
      </div>

      {showResults && (
        <div className="absolute left-0 right-0 top-full z-20 mt-2 max-h-80 overflow-y-auto rounded-xl border border-white/[0.08] bg-[#0b111c] shadow-2xl shadow-black/50">
          {results.length === 0 ? (
            <p className="px-3 py-3 text-sm text-white/40">{t("search.noResults")}</p>
          ) : (
            results.map((result) => (
              <button
                key={result.id}
                onClick={result.onSelect}
                className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm text-white/75 transition hover:bg-white/[0.04] hover:text-white"
              >
                <span>{result.label}</span>
                <span className="text-[10px] uppercase tracking-[0.12em] text-accent-gold/60">{result.hint}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
