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
          400: '#5c7cfc',
          500: '#1e3a5f',   // KopiLuvium navy primary
          600: '#172f50',
          700: '#102440',
          800: '#0a1a30',
          900: '#050f1e',
        },
        // Gold / yellow accent (like the menu tag lines)
        gold: {
          50:  '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',   // gold accent
          600: '#d97706',
          700: '#b45309',
          800: '#92400e',
          900: '#78350f',
        },
        // Cream background
        cream: {
          50:  '#fdfaf5',
          100: '#faf5eb',
          200: '#f5ead6',
          300: '#eddfc2',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
