import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#0F3F67',
          50: '#F0F6FA',
          100: '#DCEAF4',
          200: '#B9D5EA',
          300: '#8AB7DA',
          400: '#5492C2',
          500: '#1B5E94',
          600: '#0F3F67',
          700: '#0C3253',
          800: '#092640',
          900: '#071D31',
          950: '#041220',
        },
        action: {
          DEFAULT: '#059669',
          50: '#ECFDF5',
          100: '#D1FAE5',
          200: '#A7F3D0',
          300: '#6EE7B7',
          400: '#34D399',
          500: '#059669',
          600: '#047857',
          700: '#065F46',
        },
        error: {
          DEFAULT: '#DC2626',
          50: '#FEF2F2',
          100: '#FEE2E2',
          500: '#EF4444',
          600: '#DC2626',
        },
        warning: {
          DEFAULT: '#D97706',
          50: '#FFFBEB',
          100: '#FEF3C7',
          500: '#F59E0B',
          600: '#D97706',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'Inter', 'system-ui', 'sans-serif'],
        canvas: ['"Times New Roman"', 'Times', 'serif'],
      },
      boxShadow: {
        'a4': '0 4px 20px -2px rgba(0, 0, 0, 0.08), 0 2px 6px -1px rgba(0, 0, 0, 0.04), 0 0 0 1px rgba(0, 0, 0, 0.05)',
        'a4-hover': '0 10px 25px -3px rgba(0, 0, 0, 0.1), 0 4px 10px -2px rgba(0, 0, 0, 0.05), 0 0 0 1px rgba(0, 0, 0, 0.08)',
      },
      spacing: {
        'a4-w': '210mm',
        'a4-h': '297mm',
        'nd30-top': '20mm',
        'nd30-bottom': '20mm',
        'nd30-left': '30mm',
        'nd30-right': '15mm',
      },
    },
  },
  plugins: [],
};

export default config;
