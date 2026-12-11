/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#FEF4EC',
          100: '#FDE6D3',
          200: '#FBCCAB',
          300: '#F8AC7B',
          400: '#F5965A',
          500: '#F47A20',
          600: '#E06312',
          700: '#BA4C0D',
          800: '#943D12',
          900: '#783512',
          DEFAULT: '#F47A20',
        },
        ink: {
          DEFAULT: '#171717',
          soft: '#404040',
          muted: '#8A8A8A',
          faint: '#B5B5B5',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          alt: '#F7F7F7',
        },
        success: {
          50: '#ECFDF3',
          100: '#D1FADF',
          500: '#12B76A',
          600: '#03974C',
          700: '#027A48',
        },
        warning: {
          50: '#FFFAEB',
          100: '#FEF0C7',
          500: '#F79009',
          600: '#DC6803',
          700: '#B54708',
        },
        danger: {
          50: '#FEF3F2',
          100: '#FEE4E2',
          500: '#F04438',
          600: '#D92D20',
          700: '#B42318',
        },
        info: {
          50: '#EFF8FF',
          100: '#D1E9FF',
          500: '#2E90FA',
          600: '#175CD3',
          700: '#1849A9',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        display: ['Sora', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(23,23,23,0.05), 0 4px 16px rgba(23,23,23,0.06)',
        pop: '0 12px 40px rgba(23,23,23,0.14)',
        soft: '0 1px 3px rgba(23,23,23,0.07)',
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.25rem',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.35s ease-out both',
        'fade-in': 'fade-in 0.25s ease-out both',
        'scale-in': 'scale-in 0.2s ease-out both',
      },
    },
  },
  plugins: [],
};
