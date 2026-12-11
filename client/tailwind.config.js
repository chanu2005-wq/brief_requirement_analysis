/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Stitch design tokens
        navy: '#1E1B4B',
        indigo: '#4338CA',
        violet: '#7C3AED',
        ink: '#000000',
        muted: '#64748B',
        bg: '#FFFFFF',
        border: '#E2E8F0',
        confirmed: '#16A34A',
        unclear: '#D97706',
        missing: '#DC2626',
        // Semantic surface colors
        surface: '#FFFFFF',
        'surface-hover': '#F1F5F9',
        'surface-active': '#E2E8F0',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['Red Hat Mono', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        DEFAULT: '0.75rem',    // 12px
        sm: '0.5rem',          // 8px
        lg: '1rem',            // 16px
        xl: '1.5rem',          // 24px
        full: '9999px',
      },
      boxShadow: {
        sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
        DEFAULT: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
        md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
        lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
      },
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
      },
    },
  },
  plugins: [],
};
