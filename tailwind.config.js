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
        // Fresh Market & Smart Saver (Identidade Autoral)
        brand: {
          50: "#ECFDF5",
          100: "#D1FAE5",
          200: "#A7F3D0",
          300: "#6EE7B7",
          400: "#34D399",
          500: "#10B981", // Fresh Emerald
          600: "#059669", // Verde Supermercado Principal
          700: "#047857",
          800: "#065F46",
          900: "#064E3B",
          DEFAULT: "#059669",
        },
        market: {
          canvas: "#F8FAFC",     // Fundo principal (Slate 50) fresco e legível sob luz forte
          card: "#FFFFFF",       // Superfície de cartões brancos com contraste absoluto
          subtle: "#F1F5F9",     // Fundo secundário / inputs
          border: "#E2E8F0",     // Bordas refinadas e nítidas
          borderDark: "#CBD5E1",
        },
        text: {
          main: "#0F172A",       // Slate 900 (Contraste 14:1)
          muted: "#475569",      // Slate 600
          subtle: "#64748B",     // Slate 500
          inverse: "#FFFFFF",
        },
        savings: {
          text: "#059669",
          bg: "#ECFDF5",
          border: "#A7F3D0",
        },
        inflation: {
          text: "#DC2626",
          bg: "#FEF2F2",
          border: "#FECACA",
        },
        accent: {
          amber: "#D97706",
          amberBg: "#FFFBEB",
          purple: "#7C3AED",
          purpleBg: "#F5F3FF",
          sky: "#0284C7",
          skyBg: "#F0F9FF",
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
        "large-title": ["34px", { lineHeight: "44px", fontWeight: "700" }],
        "title-1": ["28px", { lineHeight: "36px", fontWeight: "700" }],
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
        pill: "9999px",
        full: "9999px",
      },
    },
  },
  plugins: [],
};
