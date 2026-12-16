/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Tokens del HTML aprobado (M00): leen las variables de src/styles/tokens.css.
        wine: 'var(--wine)',
        coral: 'var(--coral)',
        tang: 'var(--tang)',
        peach: 'var(--peach)',
        ink: 'var(--ink)',
        muted: 'var(--muted)',
        faint: 'var(--faint)',
        line: 'var(--line)',
        line2: 'var(--line2)',
        soft: 'var(--soft)',
        ok: 'var(--ok)',
        okbg: 'var(--okbg)',
        bad: 'var(--bad)',
        badbg: 'var(--badbg)',
        warn: 'var(--warn)',
        warnbg: 'var(--warnbg)',
        info: 'var(--info)',
        infobg: 'var(--infobg)',
        poppins: {
          winedark: '#4F000B',
          brandred: '#720026',
          coral: '#CE4257',
          tangerine: '#FF7F51',
          peach: '#FF9B54',
          surface: '#FDFBFA',
          subtle: '#F7F2F2',
          border: '#EADCDC',
          cream: '#F6EFE9',
          paneltext: '#F3D9D3',
          panelfoot: '#E9C4BC',
          ink: '#2A1418',
          muted: '#6E5F5B',
          disabled: '#EADCDC',
          inputborder: '#E2D2CB',
          cardborder: '#EEE2DB',
          softbox: '#FDF3EC',
          successbg: '#E6F2EA',
          successicon: '#2E7D4F',
          successtext: '#2E5E43',
          errorbg: '#FCE9EC',
          erroricon: '#B8304A',
        },
      },
      fontFamily: {
        sans: ['Poppins', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 2px 8px -2px rgba(79, 0, 11, 0.05), 0 4px 16px -4px rgba(79, 0, 11, 0.08)',
        'elevated': '0 8px 30px rgba(79, 0, 11, 0.12)',
        'cuenta-card': '0 12px 30px rgba(73, 0, 7, 0.08)',
      },
      borderRadius: {
        'brand': '12px',
        'card': '16px',
      }
    },
  },
  plugins: [],
}
