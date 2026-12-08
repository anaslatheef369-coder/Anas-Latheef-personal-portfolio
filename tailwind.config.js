/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#07050E", // Deep cosmic blackberry obsidian
        surface: "rgba(18, 12, 28, 0.72)", // Smoked plum-obsidian glass
        border: "rgba(255, 210, 76, 0.24)", // Candy golden rim
        primary: {
          DEFAULT: "#FFD24C", // Signature Candy Golden
          light: "#FFF0A6", // Spun Sugar Gold
          gold: "#FFD24C", // Candy Golden
          amber: "#FFB347", // Candy Butterscotch
          gradient: "#FF5C8D", // Candy Strawberry Rose
        },
        candy: {
          gold: "#FFD24C", // Signature Candy Golden
          goldLight: "#FFF0A6",
          goldDeep: "#F5A623",
          tangerine: "#FF8C42", // Candy Tangerine (from solar orange)
          strawberry: "#FF5C8D", // Candy Strawberry (from solar coral)
          mint: "#38F2D6", // Candy Mint (from cosmic teal)
          sky: "#57B8FF", // Candy Cotton-Sky (from Earth blue)
          grape: "#9B87FF", // Candy Grape-Periwinkle (from cosmic violet / Neptune)
          peach: "#FFAB73", // Candy Peach (Jupiter)
        },
        // Keep cosmic aliases mapped directly to respective candy colors for compatibility
        cosmic: {
          gold: "#FFD24C",
          orange: "#FF8C42",
          amber: "#FFD24C",
          coral: "#FF5C8D",
          teal: "#38F2D6",
          violet: "#9B87FF",
          sky: "#57B8FF",
        },
        status: {
          green: "#38F2D6", // Candy Mint
          red: "#FF5C8D", // Candy Strawberry
        },
        text: {
          main: "#FFF9F2", // Warm sugar-pearl white
          muted: "#C8B8D8", // Soft candy-lavender muted
        },
      },
      fontFamily: {
        sans: ['"Manrope"', 'system-ui', 'sans-serif'],
        display: ['"Manrope"', '"Outfit"', 'system-ui', 'sans-serif'],
        atom: ['"Outfit"', '"Manrope"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        'candy-gold': '0 0 32px rgba(255, 210, 76, 0.38)',
        'candy-gold-lg': '0 0 64px rgba(255, 210, 76, 0.45)',
        'candy-berry': '0 0 30px rgba(255, 92, 141, 0.36)',
        'candy-mint': '0 0 28px rgba(56, 242, 214, 0.34)',
        'solar': '0 0 30px rgba(255, 210, 76, 0.35)',
        'solar-lg': '0 0 60px rgba(255, 140, 66, 0.42)',
        'amber': '0 0 25px rgba(255, 210, 76, 0.32)',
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
