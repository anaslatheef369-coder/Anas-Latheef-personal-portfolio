/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#05040A", // Deep warm cosmic obsidian
        surface: "rgba(18, 12, 24, 0.62)", // Smoked obsidian glass
        border: "rgba(255, 122, 47, 0.2)", // Warm solar-tinted glass border
        primary: {
          DEFAULT: "#FF6B1A", // Vibrant Solar Orange
          light: "#FF9B42", // Luminous Tangerine
          gold: "#FFB84D", // Warm Amber Gold
          gradient: "#FF3358", // Solar Crimson Coral
        },
        cosmic: {
          orange: "#FF6B1A",
          amber: "#FFB84D",
          coral: "#FF3D5A",
          teal: "#18E0D1",
          violet: "#6E3AFF",
        },
        status: {
          green: "#18E0D1", // Complementary cosmic teal
          red: "#FF6B1A", // Primary solar orange
        },
        text: {
          main: "#FFF8F3", // Warm crisp white
          muted: "#B8A9C2", // Soft cosmic lavender-grey
        }
      },
      fontFamily: {
        sans: ['"Inter"', 'sans-serif'],
        display: ['"Outfit"', 'sans-serif'],
      },
      boxShadow: {
        'solar': '0 0 30px rgba(255, 107, 26, 0.35)',
        'solar-lg': '0 0 60px rgba(255, 107, 26, 0.45)',
        'amber': '0 0 25px rgba(255, 184, 77, 0.3)',
      },
      animation: {
        'spin-slow': 'spin 24s linear infinite',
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
          '50%': { transform: 'translateY(-10px)' },
        },
      },
    },
  },
  plugins: [],
}
