/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Google AI Studio palette
        google: {
          blue: '#8ab4f8',
          blueHover: '#aecbfa',
          green: '#34a853',
          yellow: '#fbbc04',
          red: '#ea4335',
        },
        dark: {
          bg: '#131314',
          surface: '#1e1f20',
          surfaceHover: '#28292a',
          border: '#3c4043',
          borderHover: '#5f6368',
          text: '#e3e3e3',
          textMuted: '#9aa0a6',
          textDim: '#5f6368',
        },
      },
      fontFamily: {
        sans: ['Google Sans', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      borderRadius: {
        'full': '100px',
      },
    },
  },
  plugins: [],
}
