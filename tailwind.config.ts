import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { 50: "#FDF1F1", 100: "#FADDDD", 500: "#E8595C", 600: "#D4474A", 700: "#B23A3D" },
        ink: "#1C1B1B",
        muted: "#6B6767",
        line: "#ECE9E9",
        surface: "#F7F5F5",
      },
      fontFamily: { sans: ["var(--font-sans)", "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
};
export default config;
