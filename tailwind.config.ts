import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brown: { DEFAULT: "#5C3A21", 50: "#F6EFE9", 100: "#E9D9CB", 300: "#A57C5C", 700: "#4A2E1A", 900: "#2E1C0F" },
        gold: { DEFAULT: "#D4AF37", 50: "#FBF6E4", 100: "#F4E7B5", 300: "#E3C96E", 600: "#B8952A", 700: "#94771F" },
        cream: { DEFAULT: "#F5E9DA", 50: "#FBF6EF", 200: "#EEDDC6" },
        forest: { DEFAULT: "#2E4A3D", 50: "#E7EEEA", 300: "#5E7F6F", 700: "#1F3329" },
        charcoal: { DEFAULT: "#2C2C2C", 400: "#6B6B6B", 300: "#9A9A9A" },
        ivory: "#FFFDF9",
      },
      fontFamily: {
        display: ["var(--font-playfair)", "Georgia", "serif"],
        sans: ["var(--font-poppins)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        luxe: "0 20px 50px -20px rgba(92, 58, 33, 0.35)",
        glow: "0 0 0 1px rgba(212, 175, 55, 0.35), 0 12px 40px -12px rgba(212, 175, 55, 0.45)",
      },
      backgroundImage: {
        "gold-sheen": "linear-gradient(120deg, #B8952A 0%, #F4E7B5 45%, #D4AF37 60%, #94771F 100%)",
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
