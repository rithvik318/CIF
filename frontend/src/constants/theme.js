// Brand tokens mirrored from tailwind.config.js for use in JS (charts, inline SVG, etc.).
export const COLORS = {
  navy: '#0B2349',
  navyDark: '#081A38',
  iitblue: '#1A56DB',
  iitblueDark: '#1E40AF',
  iitblueLight: '#EFF4FF',
  gold: '#C9A227',
  goldDark: '#A8851D',
}

export const FONTS = {
  display: "'Plus Jakarta Sans', sans-serif",
  body: "'Inter', sans-serif",
}

// Palette used by admin charts (recharts) so colours stay consistent.
export const CHART_COLORS = [
  COLORS.iitblue,
  COLORS.gold,
  COLORS.navy,
  '#0EA5E9',
  '#10B981',
  '#8B5CF6',
]
