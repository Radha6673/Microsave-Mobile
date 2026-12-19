/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#0B3C5D",
          light: "#134F78",
          dark: "#072A42",
        },
        teal: {
          DEFAULT: "#1B7F79",
          light: "#239C95",
          soft: "#E4F4F3",
        },
        gold: {
          DEFAULT: "#E3A008",
          light: "#F5B82E",
          soft: "#FDF5E0",
          dark: "#B47B00",
        },
        surface: {
          DEFAULT: "#EEF4F8",
          card: "#FFFFFF",
          muted: "#E2ECF3",
        },
        ink: {
          DEFAULT: "#0F172A",
          secondary: "#475569",
          muted: "#64748B",
        },
        border: {
          DEFAULT: "#D8E4EE",
        },
      },
    },
  },
  plugins: [],
};
