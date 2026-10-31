/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./app/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: {
          50: "#ECFDF5",
          100: "#D1FAE5",
          200: "#A7F3D0",
          400: "#34D399",
          DEFAULT: "#10B981", // Emerald economia
          dark: "#059669",
        },
        savings: {
          green: "#10B981",
          emerald: "#059669",
          mint: "#6EE7B7",
        },
        inflation: {
          red: "#EF4444",
          rose: "#F43F5E",
          dark: "#B91C1C",
        },
        accent: {
          amber: "#F59E0B",
          sky: "#38BDF8",
          purple: "#8B5CF6",
        },
        grayscale: {
          100: "#FFFFFF",
          200: "#F1F5F9",
          300: "#CBD5E1",
          400: "#94A3B8",
          500: "#64748B",
          600: "#242B38", // Bordas e cartões secundários (estilo nomad-log)
          700: "#161B26", // Superfície de card
          800: "#0F121A", // Fundo da aplicação
          900: "#080A0F", // Fundo profundo / bottom sheets
        },
      },
      fontFamily: {
        sans: ["SpaceGrotesk_400Regular", "sans-serif"],
        regular: ["SpaceGrotesk_400Regular", "sans-serif"],
        medium: ["SpaceGrotesk_500Medium", "sans-serif"],
        semibold: ["SpaceGrotesk_600SemiBold", "sans-serif"],
        bold: ["SpaceGrotesk_700Bold", "sans-serif"],
      },
      fontSize: {
        "large-title": ["34px", { lineHeight: "48px", fontWeight: "700" }],
        "title-1": ["28px", { lineHeight: "38px", fontWeight: "700" }],
        "title-2": ["24px", { lineHeight: "32px", fontWeight: "600" }],
        "title-3": ["20px", { lineHeight: "28px", fontWeight: "600" }],
        headline: ["18px", { lineHeight: "26px", fontWeight: "600" }],
        subheadline: ["15px", { lineHeight: "22px", fontWeight: "500" }],
        body: ["16px", { lineHeight: "24px", fontWeight: "400" }],
        "body-2": ["14px", { lineHeight: "20px", fontWeight: "400" }],
        callout: ["15px", { lineHeight: "21px", fontWeight: "500" }],
        footnote: ["13px", { lineHeight: "18px", fontWeight: "400" }],
        caption: ["12px", { lineHeight: "16px", fontWeight: "500" }],
      },
      borderRadius: {
        xs: "6px",
        sm: "8px",
        md: "12px",
        lg: "16px",
        xl: "20px",
        "2xl": "24px",
        pill: "32px",
        full: "9999px",
      },
    },
  },
  plugins: [],
};

