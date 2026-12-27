/** @type {import('tailwindcss').Config} */
const v = name => `rgb(var(--${name}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    // Replaces Tailwind's palette on purpose: every colour in the app has one job.
    // Values live in src/index.css, so light and dark share the same class names.
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      ground: v('ground'),     // page background
      band: v('band'),         // header, section headings, side panels
      surface: v('surface'),   // dialogs, inputs, and text on ink
      sunken: v('sunken'),     // hovers and wells
      line: v('line'),         // light rules
      ink: v('ink'),           // text, actions, heavy rules
      muted: v('muted'),       // secondary text
      mark: v('mark'),         // part-filled tiles, selection
      'on-mark': v('on-mark'),
      failed: v('failed'),     // failing and errors only
    },
    fontFamily: {
      sans: ['"Archivo Variable"', 'Archivo', 'Arial', 'sans-serif'],
    },
    extend: {
      borderRadius: { DEFAULT: '2px', sheet: '3px', tile: '5px' },
      maxWidth: { page: '84rem' },
    },
  },
  plugins: [],
}
