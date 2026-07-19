export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        ama: {
          bg: '#06060F',
          surface: '#0E0E24',
          border: '#1E1E4A',
          card: '#12122E',
          text: '#F0E6FF',
          muted: '#7B7BA6',
          pink: '#FF2D95',
          cyan: '#00E5FF',
          purple: '#A855F7',
          yellow: '#FFD700',
          green: '#39FF14',
          orange: '#FF6B35',
          white: '#FFFFFF',
        },
      },
      fontFamily: {
        sans: ['Quicksand', 'Poppins', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
        display: ['Poppins', 'Quicksand', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'neon-pink': '0 0 10px #FF2D95, 0 0 30px #FF2D9544, 0 0 60px #FF2D9522',
        'neon-cyan': '0 0 10px #00E5FF, 0 0 30px #00E5FF44, 0 0 60px #00E5FF22',
        'neon-purple': '0 0 10px #A855F7, 0 0 30px #A855F744, 0 0 60px #A855F722',
        'neon-yellow': '0 0 10px #FFD700, 0 0 30px #FFD70044, 0 0 60px #FFD70022',
        'neon-green': '0 0 10px #39FF14, 0 0 30px #39FF1444, 0 0 60px #39FF1422',
        'glow-sm': '0 0 6px currentColor, 0 0 12px currentColor',
        'glow-md': '0 0 12px currentColor, 0 0 24px currentColor',
      },
      animation: {
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        float: 'float 4s ease-in-out infinite',
        sparkle: 'sparkle 1.5s ease-in-out infinite',
        'bounce-in': 'bounceIn 0.5s cubic-bezier(0.68, -0.55, 0.265, 1.55)',
        'slide-up': 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
        shimmer: 'shimmer 2s linear infinite',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { filter: 'brightness(1) drop-shadow(0 0 6px currentColor)' },
          '50%': { filter: 'brightness(1.3) drop-shadow(0 0 16px currentColor)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        sparkle: {
          '0%, 100%': { opacity: '0', transform: 'scale(0) rotate(0deg)' },
          '50%': { opacity: '1', transform: 'scale(1) rotate(180deg)' },
        },
        bounceIn: {
          '0%': { transform: 'scale(0.3)', opacity: '0' },
          '50%': { transform: 'scale(1.08)' },
          '70%': { transform: 'scale(0.95)' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      backgroundImage: {
        'ama-gradient': 'linear-gradient(180deg, #0E0E24 0%, #06060F 50%, #0A0A1E 100%)',
        'ama-card': 'linear-gradient(135deg, #12122E 0%, #1A1A3E 100%)',
        'ama-neon': 'linear-gradient(90deg, #FF2D95, #A855F7, #00E5FF, #FFD700)',
      },
    },
  },
  plugins: [],
};
