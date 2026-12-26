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
      ground: v('ground'),     // the page is the paper
      band: v('band'),         // shaded bands, as on a printed form
      surface: v('surface'),   // dialogs and inputs
      sunken: v('sunken'),     // hovers and wells
      line: v('line'),         // printed rules
      ink: v('ink'),
      muted: v('muted'),
      print: v('print'),       // maroon form ink: headings and heavy rules
      pen: v('pen'),           // ballpoint blue: links, actions, anything the student fills in
      'on-pen': v('on-pen'),
      mark: v('mark'),         // highlighter: "you can take this"
      'on-mark': v('on-mark'),
      passed: v('passed'),
      enrolled: v('enrolled'),
      waived: v('waived'),
      incomplete: v('incomplete'),
      failed: v('failed'),
    },
    fontFamily: {
      sans: ['"Archivo Variable"', 'Archivo', 'Arial', 'sans-serif'],
    },
    extend: {
      borderRadius: { DEFAULT: '2px', sheet: '3px' },
      maxWidth: { page: '84rem' },
    },
  },
  plugins: [],
}
