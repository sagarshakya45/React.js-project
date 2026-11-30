/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: '#1E1B4B', // Royal Deep Cosmic Indigo
          dark: '#0F0C24',    // Midnight Obsidian
          light: '#312E81',   // Rich Slate Indigo
        },
        emerald: {
          DEFAULT: '#7C3AED', // Royal Amethyst / Electric Violet Primary
          hover: '#6D28D9',   // Deep Violet
          light: '#A78BFA',   // Luminous Lilac Accent
        },
        ivory: {
          DEFAULT: '#F8FAFC', // Slate-50 Clean Canvas
          dark: '#F1F5F9',    // Slate-100
          light: '#FFFFFF',   // Pure White
        },
        charcoal: {
          DEFAULT: '#0F172A', // Slate-900 High Contrast
          light: '#334155',   // Slate-700
          muted: '#64748B',   // Slate-500
        },
        sage: {
          DEFAULT: '#E2E8F0', // Slate-200 border
          light: '#F5F3FF',   // Soft Violet Ice tint
          dark: '#DDD6FE',    // Violet border tint
        },
        gold: {
          DEFAULT: '#F59E0B', // Cyber Amber / Gold Accent
          light: '#FBBF24',   // Light Amber
          dark: '#D97706',    // Dark Amber
        },
      },
      fontFamily: {
        serif: ['Georgia', 'Cambria', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 4px 20px -2px rgba(124, 58, 237, 0.05), 0 2px 6px -1px rgba(0, 0, 0, 0.03)',
        'card-hover': '0 12px 30px -4px rgba(124, 58, 237, 0.16), 0 4px 10px -2px rgba(0, 0, 0, 0.05)',
        'emerald-glow': '0 0 20px -3px rgba(139, 92, 246, 0.55)',
        'gold-glow': '0 0 20px -3px rgba(245, 158, 11, 0.45)',
      },
    },
  },
  plugins: [],
};
