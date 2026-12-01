/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        forest: '#064e3b',
        gold: '#d97706',
        cream: '#fafaf9',
      },
    },
  },
  plugins: [],
};
