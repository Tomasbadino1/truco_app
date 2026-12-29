export const Colors = {
  background: '#000000',
  surface: '#111111',
  surfaceWarm: '#1A1612',
  border: '#2E261E',

  amber: '#D97706',
  ember: '#E04F33',
  wood: '#E8D3B5',
  head: '#C93B2B',
  text: '#F5EFE6',
  textSecondary: '#A89F91',

  gold: '#C69749',
  goldDim: '#8C6239',
  header: '#120C08',
  panel: 'rgba(10, 6, 4, 0.55)',
  woodDark: '#1B110A',
  woodMid: '#26180F',
  woodWarm: '#332114',
} as const;

export type AppColors = typeof Colors;
