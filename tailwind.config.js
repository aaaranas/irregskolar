/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Space Grotesk"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Deep forest green — academic, calmer than a bright green.
        brand: {
          50:  '#eef7f2',
          100: '#d4ebe0',
          200: '#abd8c3',
          300: '#79bd9f',
          400: '#4b9d7b',
          500: '#2f8362',
          600: '#216a4e',
          700: '#1c5440',
          800: '#184235',
          900: '#113026',
        },
        // Warm gold accent for CTAs / "available" highlights.
        gold: {
          50:  '#fdf8ec',
          100: '#f9ebc6',
          200: '#f2d588',
          300: '#ebbb4e',
          400: '#e3a328',
          500: '#c9851d',
          600: '#a36418',
          700: '#824c1a',
          800: '#6b3e1b',
          900: '#5b3419',
        },
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(16 24 40 / 0.04), 0 1px 3px 0 rgb(16 24 40 / 0.05)',
        'card-hover': '0 12px 32px -10px rgb(16 24 40 / 0.18)',
        soft: '0 2px 10px -3px rgb(16 24 40 / 0.10)',
        ring: '0 0 0 1px rgb(16 24 40 / 0.05)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      keyframes: {
        'fade-in-up': {
          '0%':   { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        'fade-in-up': 'fade-in-up 0.4s cubic-bezier(0.21, 1, 0.4, 1) both',
      },
    },
  },
  plugins: [],
}
