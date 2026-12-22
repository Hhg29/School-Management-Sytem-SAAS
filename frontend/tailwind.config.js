import defaultTheme from 'tailwindcss/defaultTheme';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Primary action colour: fountain-pen ink blue
        brand: {
          50: '#EFF3FF', 100: '#DDE6FF', 200: '#BFD0FF', 300: '#93AEFF', 400: '#6385F5',
          500: '#3F61E4', 600: '#2F49C9', 700: '#263BA3', 800: '#212F80', 900: '#1B265F',
        },
        // Sidebar / login panel: the exercise-book cover
        cover: { 700: '#27397F', 800: '#1D2B66', 900: '#16214F' },
        // Notebook margin line: errors and destructive actions only
        margin: {
          50: '#FEF1F2', 100: '#FDE1E3', 200: '#FBC9CD', 500: '#DC4A55', 600: '#C23440', 700: '#A02833',
        },
        // Highlighter: active-item tick, pinned items
        highlighter: { 100: '#FFF6CC', 300: '#F9DF7B', 400: '#F5CF45', 500: '#E8BA1B' },
        // Cool white paper and the ruled-line colour used for every border
        paper: '#F5F7FB',
        rule: '#DDE3F0',
        ink: { DEFAULT: '#18213D', soft: '#3A4565', muted: '#5B6580', faint: '#8A93AB' },
      },
      fontFamily: {
        sans: ['"Figtree Variable"', ...defaultTheme.fontFamily.sans],
        display: ['"Literata Variable"', ...defaultTheme.fontFamily.serif],
      },
      boxShadow: {
        pop: '0 12px 32px -10px rgba(24, 33, 61, 0.28), 0 2px 6px rgba(24, 33, 61, 0.08)',
      },
    },
  },
  plugins: [],
};
