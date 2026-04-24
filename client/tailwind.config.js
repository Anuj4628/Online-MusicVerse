/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#b026ff', // Neon Purple
        secondary: '#00f0ff', // Cyber Cyan
        accent: '#ff003c', // Neon Pink/Red
        dark: {
          100: '#0a0a0c', // Deep Space Background
          200: '#121216', // Elevated Surface
          300: '#1a1a24', // Hover states
          400: '#2d2d3d', // Borders/Lines
        },
        light: {
          100: '#ffffff',
          200: '#a3a3b5', // Muted text
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      boxShadow: {
        'neon': '0 0 10px rgba(176, 38, 255, 0.5), 0 0 20px rgba(176, 38, 255, 0.3)',
        'neon-cyan': '0 0 10px rgba(0, 240, 255, 0.5), 0 0 20px rgba(0, 240, 255, 0.3)',
      }
    },
  },
  plugins: [],
}
