/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        alabaster: '#F9F9F9',
        card: '#FFFFFF',
        line: '#EAEAEA',
        forest: { DEFAULT: '#1B3B2B', 600: '#2A5A41', 100: '#E4EEE8' },
        ink: '#111111',
        slate2: '#666666',
        flag: '#B4442F',
        amber2: '#A9690B',
      },
      fontFamily: {
        serif: ['Newsreader', 'Georgia', 'serif'],
        sans: ['Manrope', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        lift: '0 1px 2px rgba(17,17,17,0.04), 0 12px 32px -12px rgba(17,17,17,0.18)',
        dock: '0 8px 40px -8px rgba(17,17,17,0.28)',
      },
    },
  },
  plugins: [],
};
