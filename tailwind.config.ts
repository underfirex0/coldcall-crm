import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#FAF9F6",
        surface: "#FFFFFF",
        border: "#E7E4DC",
        ink: {
          900: "#1C1B18",
          700: "#3D3B34",
          500: "#6B6A62",
          300: "#A6A399",
        },
        accent: {
          50: "#EAF3F0",
          100: "#CFE4DC",
          300: "#8FC2AF",
          500: "#2F7A63",
          600: "#256350",
          700: "#1B4A3D",
        },
        warn: {
          100: "#FCEFD9",
          500: "#C98A2B",
          700: "#8A5D17",
        },
        danger: {
          100: "#F9E2E0",
          500: "#B84A3E",
          700: "#7C312A",
        },
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      borderRadius: {
        xl: "14px",
        "2xl": "20px",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(28,27,24,0.04), 0 4px 16px rgba(28,27,24,0.04)",
      },
    },
  },
  plugins: [],
};
export default config;
