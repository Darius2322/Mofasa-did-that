import type { Config } from "tailwindcss";

const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { 50: v("brand-50"), 100: v("brand-100"), 500: "#E8595C", 600: "#D4474A", 700: "#B23A3D" },
        ink: v("ink"),
        muted: v("muted"),
        line: v("line"),
        surface: v("surface"),
        page: v("page"),
      },
      fontFamily: { sans: ["var(--font-sans)", "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
};
export default config;
