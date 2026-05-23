/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#8b5cf6",
          dark: "#4c1d95",
          light: "#a78bfa",
        },
        surface: {
          DEFAULT: "#0f0f1a",
          elevated: "#1a1a2e",
          card: "#16213e",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        meme: ["Impact", "Arial Narrow", "sans-serif"],
      },
      animation: {
        "reaction-fly": "fly-up 0.6s ease-out forwards",
        "pulse-glow": "pulse-glow 2s ease-in-out infinite",
      },
      keyframes: {
        "fly-up": {
          "0%": { transform: "translateY(0) scale(1)", opacity: "1" },
          "100%": { transform: "translateY(-60px) scale(1.5)", opacity: "0" },
        },
        "pulse-glow": {
          "0%, 100%": { boxShadow: "0 0 10px rgba(139,92,246,0.3)" },
          "50%": { boxShadow: "0 0 25px rgba(139,92,246,0.6)" },
        },
      },
    },
  },
  plugins: [],
};
