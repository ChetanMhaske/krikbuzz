/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        stadium: {
          bg: '#080C18',
          surface: '#111728',
          elevated: '#172036',
          border: '#26324E',
        },
        lime: {
          neon: '#C8F92E',
          hover: '#D6FF54',
        },
        cyan: {
          neon: '#2ED9FF',
        },
        wicket: {
          red: '#FF4D6D',
        },
        ink: {
          primary: '#FFFFFF',
          secondary: '#8B95B0',
          muted: '#6E7A99',
        },
      },
      fontFamily: {
        display: ['"Barlow Condensed"', '"Impact"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        lime: '0 0 24px rgba(200, 249, 46, 0.22)',
        wicket: '0 0 24px rgba(255, 77, 109, 0.2)',
      },
    },
  },
  plugins: [],
};
