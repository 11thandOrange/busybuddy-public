/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        honey: '#F6B93B',
        ink: '#1C1917',
        cream: '#FBF7EC',
        sand: '#F1E7CF',
        card: '#FFFDF7',
        accent: '#8A5300',
        muted: '#57504A',
        line: '#DDD2BA',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', 'Inter', 'sans-serif'],
      },
      borderRadius: {
        button: '10px',
        card: '20px',
      },
    },
  },
  plugins: [],
};
