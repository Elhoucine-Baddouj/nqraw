import type { Config } from "tailwindcss";

/**
 * Jetons de thème repris tels qu'exigés par le cahier des charges (section 8,
 * PROJECT_ANALYSIS.md §8) — ne pas substituer une palette différente.
 */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: "#09090f",
        surface: {
          DEFAULT: "#12121a",
          raised: "#191923",
        },
        accent: {
          lavender: "#a091ff",
          "lavender-strong": "#a18cff",
          gold: "#f3ce7a",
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
