/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50:  '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
        },
        earth: {
          50:  '#fdf8f0',
          100: '#faebd7',
          200: '#f5d5a8',
          300: '#edb96a',
          400: '#e09a3a',
          500: '#c97d1e',
          600: '#a86218',
          700: '#884d17',
          800: '#6e3e19',
          900: '#5a3318',
        },
        soil: {
          50:  '#faf7f2',
          100: '#f0e9db',
          200: '#dfd0b8',
          300: '#c9b08e',
          400: '#b49068',
          500: '#a07850',
          600: '#8a6244',
          700: '#704f39',
          800: '#5c4232',
          900: '#4d382c',
        }
      },
      fontFamily: {
        display: ['Georgia', 'serif'],
        body: ['system-ui', 'sans-serif'],
        hindi: ['Noto Sans Devanagari', 'sans-serif']
      },
      borderRadius: {
        'xl': '1rem',
        '2xl': '1.5rem',
        '3xl': '2rem',
      },
      boxShadow: {
        'soft': '0 2px 15px -3px rgba(0,0,0,0.07), 0 10px 20px -2px rgba(0,0,0,0.04)',
        'card': '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
        'elevated': '0 10px 40px -10px rgba(0,0,0,0.15)',
      }
    },
  },
  plugins: [],
}