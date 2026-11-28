/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#0B2349', 900: '#081A38', 800: '#0B2349', 700: '#103161', 600: '#16407C' },
        iitblue: { DEFAULT: '#1A56DB', dark: '#103A8C', light: '#E8F0FE', 50: '#EEF4FF', 400: '#3B82F6' },
        gold: { DEFAULT: '#C9A227', light: '#E7D08A', dark: '#A8851A', 50: '#FBF7EA' },
        ink: '#0F172A',
      },
      fontFamily: {
        // Headings: Times New Roman. Body: Baskerville. System fonts with
        // robust serif fallbacks (no external font dependency).
        display: ['"Times New Roman"', 'Times', 'Georgia', 'serif'],
        sans: ['Baskerville', '"Libre Baskerville"', '"Baskerville Old Face"', 'Georgia', 'serif'],
      },
      fontSize: {
        // Fluid display sizes for premium hierarchy
        'display-lg': ['clamp(2.5rem, 5vw, 4rem)', { lineHeight: '1.05', letterSpacing: '-0.02em' }],
        'display-md': ['clamp(2rem, 3.6vw, 3rem)', { lineHeight: '1.1', letterSpacing: '-0.02em' }],
        'display-sm': ['clamp(1.6rem, 2.4vw, 2.25rem)', { lineHeight: '1.15', letterSpacing: '-0.01em' }],
      },
      boxShadow: {
        card: '0 1px 3px rgba(15, 23, 42, 0.06), 0 8px 24px -12px rgba(15, 23, 42, 0.12)',
        'card-hover': '0 4px 12px rgba(15, 23, 42, 0.08), 0 18px 40px -16px rgba(15, 23, 42, 0.20)',
        soft: '0 2px 8px rgba(15,23,42,0.04), 0 12px 32px -12px rgba(15,23,42,0.10)',
        float: '0 20px 50px -20px rgba(11, 35, 73, 0.35)',
        glow: '0 0 0 1px rgba(26,86,219,0.10), 0 12px 40px -12px rgba(26,86,219,0.35)',
        'gold-glow': '0 8px 30px -8px rgba(201,162,39,0.45)',
      },
      borderRadius: { xl: '0.875rem', '2xl': '1.125rem', '3xl': '1.5rem' },
      maxWidth: { container: '1200px', 'container-wide': '1320px' },
      spacing: { 4.5: '1.125rem', 18: '4.5rem', 22: '5.5rem' },
      backgroundImage: {
        'grid-light':
          'linear-gradient(rgba(255,255,255,.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.06) 1px, transparent 1px)',
        'grid-dark':
          'linear-gradient(rgba(11,35,73,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(11,35,73,.05) 1px, transparent 1px)',
      },
      keyframes: {
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(12px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        'float-slow': { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-6px)' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
      },
      animation: {
        'fade-up': 'fade-up 0.5s ease-out both',
        float: 'float 6s ease-in-out infinite',
        'float-slow': 'float-slow 8s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
