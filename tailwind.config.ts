import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Colours taken from the Hennaa Tique logo
        plum: { DEFAULT: "#7A1452", 50: "#FAF0F5", 100: "#F1D7E4", 300: "#B4668F", 700: "#5E0F3F", 900: "#3A0827" },
        rose: { DEFAULT: "#E26C9C", 50: "#FDF1F6", 100: "#F9D7E5", 300: "#EE9DBE", 600: "#CC5384", 700: "#A8396A" },
        blush: { DEFAULT: "#F9E9F0", 50: "#FDF7FA", 200: "#F2D6E3" },
        wine: { DEFAULT: "#4A1236", 50: "#F3E8EE", 300: "#8A5577", 700: "#320A23" },
        // Green kept only for success messages
        forest: { DEFAULT: "#2E6B4F", 50: "#E7F1EC", 300: "#5E9A7E", 700: "#1F4A36" },
        charcoal: { DEFAULT: "#2C2C2C", 400: "#6B6B6B", 300: "#9A9A9A" },
        ivory: "#FFFCFD",
      },
      fontFamily: {
        display: ["var(--font-playfair)", "Georgia", "serif"],
        sans: ["var(--font-poppins)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        luxe: "0 20px 50px -20px rgba(122, 20, 82, 0.30)",
        glow: "0 0 0 1px rgba(226, 108, 156, 0.35), 0 12px 40px -12px rgba(226, 108, 156, 0.45)",
      },
      backgroundImage: {
        "rose-sheen": "linear-gradient(120deg, #9A2A6B 0%, #E26C9C 45%, #C24A80 60%, #7A1452 100%)",
      },
      keyframes: {
        shimmer: { "0%": { backgroundPosition: "-200% 0" }, "100%": { backgroundPosition: "200% 0" } },
      },
      animation: { shimmer: "shimmer 6s linear infinite" },
    },
  },
  plugins: [],
};

export default config;
