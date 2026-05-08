import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx,js,jsx,mdx}'],
  theme: {
    extend: {
      colors: {
        paper: '#fbf6ec',
        paper2: '#f5ecd9',
        paper3: '#ebe0c5',
        ink: '#1a1612',
        ink2: '#5b4f3d',
        ink3: '#8a7c66',
        accent: '#a93226',
        east: '#d4a017',
        south: '#a93226',
        west: '#3a4a3f',
        north: '#fbf6ec',
        physical: '#d4a017',
        mental: '#a93226',
        spiritual: '#3a4a3f',
        emotional: '#7a4f8c',
      },
      fontFamily: {
        serif: ['"Newsreader"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        soft: '0 1px 0 rgba(26,22,18,0.04), 0 4px 14px rgba(26,22,18,0.06)',
        lift: '0 6px 30px rgba(26,22,18,0.12)',
      },
    },
  },
  plugins: [],
};
export default config;
