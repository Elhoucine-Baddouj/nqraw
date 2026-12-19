import type { Config } from "tailwindcss";

/**
 * Jetons de thème repris tels qu'exigés par le cahier des charges (section 8,
 * PROJECT_ANALYSIS.md §8) — ne pas substituer une palette différente.
 */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  /** `font-arabic` est appliqué dynamiquement via `classList` (lib/i18n.ts), jamais écrit en
   * dur dans un fichier scanné — sans ce safelist, Tailwind ne génère pas la classe. */
  safelist: ["font-arabic"],
  theme: {
    extend: {
      colors: {
        background: "#000000",
        surface: {
          DEFAULT: "#09090f",
          raised: "#191923",
        },
        accent: {
          lavender: "#a091ff",
          "lavender-strong": "#8f7bff",
          gold: "#a091ff",
          purple: "#a091ff",
          cyan: "#20d5e8",
          green: "#38d9a9",
          rose: "#ff6b91",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "sans-serif",
        ],
        arabic: ["Baloo Bhaijaan 2", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
