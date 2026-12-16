import type { Config } from 'tailwindcss';

const config: Config = {
  // Controlled by the darkMode boolean in ToneCraftContext
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // ToneCraft Brand Tokens
        ivory: '#F8F6F2',
        beige: '#E9E1D5',
        charcoal: '#252525',
        violet: '#8570B5',
        lavender: '#EEE9F6',
        muted: '#858585',
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;