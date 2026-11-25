import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        marca: "var(--marca)",
        fundo: "var(--fundo)",
        superficie: "var(--superficie)",
        borda: "var(--borda)",
        texto: { DEFAULT: "var(--texto)", 2: "var(--texto-2)", 3: "var(--texto-3)" },
      },
      fontFamily: { sans: ["var(--fonte)"], mono: ["var(--fonte-mono)"] },
      boxShadow: { card: "var(--sombra-card)" },
    },
  },
  plugins: [],
} satisfies Config;
