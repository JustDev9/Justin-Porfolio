import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./providers/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    screens: {
      sm: "768px",
      md: "1024px",
      lg: "1280px",
      xl: "2560px",
    },
    extend: {
      colors: {
        /* Primary fields */
        "field-ink": "#121210",
        "field-paper": "#F1EBDD",

        /* Accent family — copper/amber */
        accent: {
          core: "#C86B3C",
          dark: "#A35530",
          light: "#E08B5A",
        },

        /* Project fields — muted editorial */
        project: {
          clay: "#8B6F5C",
          moss: "#5C7A5E",
          slate: "#5C6B7A",
        },

        /* Text */
        text: {
          primary: "#121210",
          secondary: "#4A4A42",
          muted: "#7A7A6E",
          inverse: "#F1EBDD",
        },

        /* Borders */
        border: {
          hairline: "rgba(18, 18, 16, 0.12)",
          rule: "rgba(18, 18, 16, 0.25)",
        },

        /* Focus */
        focus: {
          ring: "#C86B3C",
        },

        /* Error */
        error: "#B91C1C",
      },
      spacing: {
        "space-1": "4px",
        "space-2": "8px",
        "space-3": "12px",
        "space-4": "16px",
        "space-6": "24px",
        "space-8": "32px",
        "space-12": "48px",
        "space-16": "64px",
        "space-24": "96px",
        "space-32": "128px",
      },
      fontFamily: {
        display: ["var(--font-space-grotesk)", "sans-serif"],
        body: ["var(--font-inter)", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
      fontSize: {
        "display-xl": [
          "clamp(2.5rem, 5vw + 1rem, 4.5rem)",
          { lineHeight: "1.1", letterSpacing: "-0.02em" },
        ],
        "display-lg": [
          "clamp(2rem, 4vw + 0.5rem, 3.75rem)",
          { lineHeight: "1.1", letterSpacing: "-0.015em" },
        ],
        "display-md": [
          "clamp(1.5rem, 3vw + 0.25rem, 2.25rem)",
          { lineHeight: "1.2", letterSpacing: "-0.01em" },
        ],
        "prose-lg": ["1.125rem", { lineHeight: "1.6" }],
        meta: ["0.75rem", { lineHeight: "1.4", letterSpacing: "0.02em" }],
        "meta-sm": ["0.6875rem", { lineHeight: "1.4", letterSpacing: "0.04em" }],
      },
      lineHeight: {
        display: "1.1",
        tight: "1.2",
        prose: "1.6",
        relaxed: "1.7",
      },
      maxWidth: {
        prose: "80ch",
      },
      borderRadius: {
        sm: "4px",
        md: "8px",
        lg: "12px",
      },
      transitionDuration: {
        fast: "120ms",
        normal: "200ms",
        slow: "350ms",
      },
      keyframes: {
        "loading-stripe": {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(16px)" },
        },
      },
      animation: {
        "loading-stripe": "loading-stripe 1s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
