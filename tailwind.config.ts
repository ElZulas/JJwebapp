import type { Config } from "tailwindcss";

export default {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "Segoe UI", "Roboto", "Arial"],
      },
      colors: {
        brand: {
          50: "#eff8ff",
          100: "#dff2ff",
          300: "#66bcf9",
          500: "#1278e9",
          600: "#0f65cd",
          900: "#082454",
        },
      },
      boxShadow: {
        glow: "0 10px 35px rgba(18, 120, 233, 0.25)",
      },
    },
  },
  plugins: [],
} satisfies Config;
