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
      ground: v('ground'),     // stainless steel page
      surface: v('surface'),   // panels
      sunken: v('sunken'),     // wells, inputs, hovers
      line: v('line'),         // rules and borders
      ink: v('ink'),
      muted: v('muted'),
      route: v('route'),       // links, selection, primary actions
      'on-route': v('on-route'),
      sign: v('sign'),         // painted yellow: "you can take this"
      'on-sign': v('on-sign'),
      passed: v('passed'),
      enrolled: v('enrolled'),
      waived: v('waived'),
      incomplete: v('incomplete'),
      failed: v('failed'),
      night: v('night'),       // the blue scene behind the jeepney, same in both themes
    },
    fontFamily: {
      sans: ['"Overpass Variable"', 'Overpass', 'system-ui', 'sans-serif'],
      sign: ['Bungee', '"Overpass Variable"', 'Impact', 'sans-serif'],
    },
    extend: {
      borderRadius: { DEFAULT: '4px', board: '10px' },
      maxWidth: { page: '76rem' },
    },
  },
  plugins: [],
}
