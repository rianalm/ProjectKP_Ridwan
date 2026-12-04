/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // KopiLuvium — Navy primary
        brand: {
          50:  '#eef2ff',
          100: '#dde6ff',
          200: '#b8c9ff',
          300: '#8aa6ff',
          400: '#4a6fa5',
          500: '#1e3a5f',   // KopiLuvium navy
          600: '#172f50',
          700: '#102440',
          800: '#0a1a30',
          900: '#050f1e',
        },
        // Gold accent
        gold: {
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
        },
      },
      fontFamily: { sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
};
