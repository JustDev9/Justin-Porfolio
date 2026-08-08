import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./providers/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--color-background)",
        surface: "var(--color-surface)",
        "surface-alt": "var(--color-surface-alt)",
        accent: "var(--color-accent)",
        "accent-hover": "var(--color-accent-hover)",
        "accent-subtle": "var(--color-accent-subtle)",
        "text-primary": "var(--color-text-primary)",
        "text-secondary": "var(--color-text-secondary)",
        "text-tertiary": "var(--color-text-tertiary)",
        border: "var(--color-border)",
        success: "var(--color-success)",
        warning: "var(--color-warning)",
      },
      fontFamily: {
        heading: ["var(--font-space-grotesk)", "sans-serif"],
        body: ["var(--font-inter)", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
      keyframes: {
        swing: {
          "0%": { transform: "rotateZ(3deg)" },
          "15%": { transform: "rotateZ(-3deg)" },
          "30%": { transform: "rotateZ(1.5deg)" },
          "45%": { transform: "rotateZ(-1.5deg)" },
          "60%": { transform: "rotateZ(0.5deg)" },
          "75%": { transform: "rotateZ(-0.5deg)" },
          "100%": { transform: "rotateZ(0deg)" },
        },
        "placeholder-shimmer": {
          "0%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
          "100%": { backgroundPosition: "0% 50%" },
        },
        "blob-orbit-1": {
          "0%": { transform: "translate(0, 0) scale(1)" },
          "25%": { transform: "translate(60px, -40px) scale(1.05)" },
          "50%": { transform: "translate(20px, -80px) scale(0.95)" },
          "75%": { transform: "translate(-40px, -20px) scale(1.08)" },
          "100%": { transform: "translate(0, 0) scale(1)" },
        },
        "blob-orbit-2": {
          "0%": { transform: "translate(0, 0) scale(1)" },
          "25%": { transform: "translate(-50px, 30px) scale(1.06)" },
          "50%": { transform: "translate(-80px, -20px) scale(0.94)" },
          "75%": { transform: "translate(30px, 50px) scale(1.04)" },
          "100%": { transform: "translate(0, 0) scale(1)" },
        },
        "blob-orbit-3": {
          "0%": { transform: "translate(0, 0) scale(1.02)" },
          "25%": { transform: "translate(40px, 60px) scale(0.96)" },
          "50%": { transform: "translate(-30px, 40px) scale(1.08)" },
          "75%": { transform: "translate(-60px, -30px) scale(0.98)" },
          "100%": { transform: "translate(0, 0) scale(1.02)" },
        },
      },
      animation: {
        swing: "swing 2s ease-out forwards",
        "placeholder-shimmer": "placeholder-shimmer 3s ease-in-out infinite",
        "blob-orbit-1": "blob-orbit-1 25s ease-in-out infinite",
        "blob-orbit-2": "blob-orbit-2 33s ease-in-out infinite",
        "blob-orbit-3": "blob-orbit-3 38s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
