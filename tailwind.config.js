/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        poppins: {
          winedark: '#4F000B',
          brandred: '#720026',
          coral: '#CE4257',
          tangerine: '#FF7F51',
          peach: '#FF9B54',
          surface: '#FDFBFA',
          subtle: '#F7F2F2',
          border: '#EADCDC',
        },
      },
      fontFamily: {
        sans: ['Poppins', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 2px 8px -2px rgba(79, 0, 11, 0.05), 0 4px 16px -4px rgba(79, 0, 11, 0.08)',
        'elevated': '0 8px 30px rgba(79, 0, 11, 0.12)',
      },
      borderRadius: {
        'brand': '12px',
        'card': '16px',
      }
    },
  },
  plugins: [],
}
