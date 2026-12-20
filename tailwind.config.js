/** @type {import('tailwindcss').Config} */
// ============================================================================
// THEME: Blush × Deep Wine × Kelly Green
// 60% Deep Wine family  → canvas, panels, cards, scrims
// 30% Blush family      → text accents, headings, borders, links, active states
// 10% Kelly Green       → ONE primary CTA per view, live/online status, focus ring
// Rules (measured WCAG 2): text on Kelly = Deep Wine (6.86:1), never white (2.21:1);
// never place Kelly on Blush (1.52:1).
// ============================================================================
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "rgb(var(--bg-canvas-rgb) / <alpha-value>)", // Wine Night (night) / Day Sky (day)
        surface: "var(--bg-surface)", // Deep Wine glass (night) / Luminous white glass (day)
        border: "var(--border-accent)", // Blush rim (night) / Deep Wine rim (day)
        wine: {
          DEFAULT: "#4A0F24", // Deep Wine (brand) — cards, raised panels
          night: "#130004", // 975 — canvas
          deep: "#1D0008", // 950 — inset controls / chips
          900: "#300012", // panels / modals
          800: "#4A0F24", // = DEFAULT
          700: "#592333", // hover surface
          600: "#6E3B49", // strong border
        },
        blush: {
          DEFAULT: "#F6CBD4", // Blush (brand) — accents, headings, borders
          light: "#FFEAEE", // highlight text
          pale: "#FFF1F4", // body text
          mid: "#F1AABA", // mid-rose category/accent step (8.09:1 on wine)
          dusty: "#D8B2BA", // dusty blush accent step (7.94:1 on wine)
          muted: "#C2AAAF", // secondary text (6.98:1 on Deep Wine)
        },
        rose: {
          DEFAULT: "#EA89A2", // Saturated Blush (same hue) — gradients, secondary category accent
          deep: "#8F2D49", // Accessible berry-rose for Day mode (7.50:1 on #FFF6F8)
        },
        kelly: {
          DEFAULT: "#2DC92A", // Kelly Green (brand) — primary action + live status
          light: "#71E26A", // hover
          deep: "#1A7F18", // pressed
          dark: "#125E10", // Kelly-700 for small status text on Day backgrounds (7.51:1)
        },
        primary: {
          DEFAULT: "#F6CBD4",
          light: "#FFEAEE",
        },
        status: {
          green: "#2DC92A",
          red: "#EA89A2",
        },
        text: {
          main: "rgb(var(--text-main-rgb) / <alpha-value>)", // Blush-pale (night) / Deep Wine (day)
          muted: "rgb(var(--text-muted-rgb) / <alpha-value>)", // Dusty blush (night) / Wine-600 (day)
        },
      },
      fontFamily: {
        sans: ['"Manrope"', 'system-ui', 'sans-serif'],
        display: ['"Manrope"', '"Outfit"', 'system-ui', 'sans-serif'],
        atom: ['"Outfit"', '"Manrope"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        'blush': '0 0 32px rgba(246, 203, 212, 0.32)',
        'blush-lg': '0 0 64px rgba(246, 203, 212, 0.38)',
        'rose': '0 0 30px rgba(234, 137, 162, 0.34)',
        'kelly': '0 0 28px rgba(45, 201, 42, 0.34)',
        'solar': '0 0 30px rgba(246, 203, 212, 0.3)',
        'solar-lg': '0 0 60px rgba(234, 137, 162, 0.36)',
        'amber': '0 0 25px rgba(246, 203, 212, 0.28)',
      },
      animation: {
        'spin-slow': 'spin 28s linear infinite',
        'pulse-glow': 'pulseGlow 4s ease-in-out infinite',
        'float-slow': 'floatSlow 6s ease-in-out infinite',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { opacity: '0.55', transform: 'scale(1)' },
          '50%': { opacity: '1', transform: 'scale(1.04)' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
    },
  },
  plugins: [],
};
