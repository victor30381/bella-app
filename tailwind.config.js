/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './*.html',
    './src/**/*.{js,ts}',
    './app.js',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: 'var(--brand-primary, #D9006C)',
          'primary-dark': 'var(--brand-primary-dark, #B8005A)',
          'primary-soft': 'var(--brand-primary-soft, #FDF2F8)',
          secondary: 'var(--brand-secondary, #8A2BE2)',
          'secondary-dark': 'var(--brand-secondary-dark, #6A1FAD)',
          'secondary-soft': 'var(--brand-secondary-soft, #F5F3FF)',
          fuchsia: 'var(--brand-primary, #D9006C)',
          'fuchsia-dark': 'var(--brand-primary-dark, #B8005A)',
          violet: 'var(--brand-secondary, #8A2BE2)',
          'violet-dark': 'var(--brand-secondary-dark, #6A1FAD)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
