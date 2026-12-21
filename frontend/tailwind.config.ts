import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        olive: {
          50: "#f3f7f4",
          100: "#e1ece4",
          200: "#c4d9ca",
          600: "#2d6a4f",
          700: "#1b4332",
          800: "#143326",
        },
      },
    },
  },
  plugins: [],
};

export default config;
