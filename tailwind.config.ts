import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class", '[data-theme="dark"]'],
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        finora: {
          ink: "#0B1020",
          panel: "#111A2E",
          line: "#26334D",
          mint: "#52E0B5",
          blue: "#6C8CFF",
        },
      },
    },
  },
  plugins: [],
};

export default config;
