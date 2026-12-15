import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#effaf3",
          100: "#d9f3e2",
          500: "#16834b",
          600: "#116a3c",
          700: "#105532",
        },
      },
    },
  },
  plugins: [],
};

export default config;
