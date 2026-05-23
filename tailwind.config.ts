import type { Config } from 'tailwindcss';
import animate from 'tailwindcss-animate';

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/app/**/*.{ts,tsx}',
    './src/features/**/*.{ts,tsx}',
    './src/components/**/*.{ts,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: '1rem',
      screens: { '2xl': '1280px' },
    },
    extend: {
      colors: {
        background: 'hsl(var(--bg-base))',
        foreground: 'hsl(var(--fg))',
        'fg-muted': 'hsl(var(--fg-muted))',
        'fg-subtle': 'hsl(var(--fg-subtle))',
        'bg-elev-1': 'hsl(var(--bg-elev-1))',
        'bg-elev-2': 'hsl(var(--bg-elev-2))',
        'bg-elev-3': 'hsl(var(--bg-elev-3))',
        muted: {
          DEFAULT: 'hsl(var(--bg-elev-1))',
          foreground: 'hsl(var(--fg-muted))',
        },
        card: {
          DEFAULT: 'hsl(var(--bg-elev-1))',
          foreground: 'hsl(var(--fg))',
        },
        popover: {
          DEFAULT: 'hsl(var(--bg-elev-3))',
          foreground: 'hsl(var(--fg))',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--border))',
        ring: 'hsl(var(--ring))',
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-fg))',
          soft: 'hsl(var(--accent-soft))',
        },
        warning: 'hsl(var(--warning))',
        danger: 'hsl(var(--danger))',
        positive: 'hsl(var(--positive))',
        negative: 'hsl(var(--negative))',
        chart: {
          1: 'hsl(var(--chart-1))',
          2: 'hsl(var(--chart-2))',
          3: 'hsl(var(--chart-3))',
          4: 'hsl(var(--chart-4))',
          5: 'hsl(var(--chart-5))',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        display: ['2.25rem', { lineHeight: '2.5rem', fontWeight: '600' }],
      },
      borderRadius: {
        sm: '0.375rem', // 6px
        md: '0.625rem', // 10px — buttons, inputs
        lg: '0.875rem', // 14px — cards, dialogs
        xl: '1.25rem', // 20px — hero KPI card
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        popover: 'var(--shadow-popover)',
        'inset-highlight': 'var(--shadow-inset-highlight)',
      },
    },
  },
  plugins: [animate],
};

export default config;
