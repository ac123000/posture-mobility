/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          aqua: "#62D0C4",
          ink: "#0B2A2E",
          teal: "#0E5A55",
          coral: "#F08A5D",
          slate: "#3C5A55",
          cream: "#F6F1E7",
          sand: "#EFE7D8",
          paper: "#FFFCF6",
        },
      },
      fontFamily: {
        body: ['"Manrope"', "ui-sans-serif", "system-ui", "sans-serif"],
        serif: ['"Instrument Serif"', "Georgia", "serif"],
      },
    },
  },
  plugins: [],
};
