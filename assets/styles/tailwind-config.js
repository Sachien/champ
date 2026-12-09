/**
 * Tailwind Play CDN theme extension mapping CSS custom properties
 * from assets/styles/theme.css into semantic gray-* and accent-* tokens.
 */
window.tailwind = window.tailwind || {};
window.tailwind.config = {
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "Roboto",
          "sans-serif",
        ],
        mono: [
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace",
        ],
      },
      colors: {
        gray: {
          1: "var(--sand-1)",
          2: "var(--sand-2)",
          3: "var(--sand-3)",
          4: "var(--sand-4)",
          6: "var(--sand-6)",
          7: "var(--sand-7)",
          9: "var(--sand-9)",
          11: "var(--sand-11)",
          12: "var(--sand-12)",
          a4: "var(--sand-a4)",
        },
        accent: {
          1: "var(--gold-1)",
          2: "var(--gold-2)",
          4: "var(--gold-4)",
          7: "var(--gold-7)",
          9: "var(--gold-9)",
          11: "var(--gold-11)",
          12: "var(--gold-12)",
        },
        green: {
          3: "var(--green-3)",
          4: "var(--green-4)",
          9: "var(--green-9)",
          text: "var(--green-text)",
        },
        red: {
          3: "var(--red-3)",
          4: "var(--red-4)",
          9: "var(--red-9)",
          text: "var(--red-text)",
        },
        blue: {
          3: "var(--blue-3)",
          4: "var(--blue-4)",
          9: "var(--blue-9)",
        },
        orange: {
          3: "var(--orange-3)",
          4: "var(--orange-4)",
          9: "var(--orange-9)",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
};
