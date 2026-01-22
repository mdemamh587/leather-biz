/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        leather: {
          primary: '#8B4513',
          secondary: '#D2691E',
          accent: '#F5DEB3',
          dark: '#5D4037',
          light: '#FFF8E1',
          gold: '#D4AF37',
        }
      },
    },
  },
  plugins: [],
}