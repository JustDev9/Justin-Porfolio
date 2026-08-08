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
      },
      animation: {
        swing: "swing 2s ease-out forwards",
        "placeholder-shimmer": "placeholder-shimmer 3s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
