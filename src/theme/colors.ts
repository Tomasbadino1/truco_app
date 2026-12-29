export const Colors = {
  background: '#000000',
  surface: '#111111',
  surfaceWarm: '#1A1612',
  border: '#2E261E',

  amber: '#D97706',
  ember: '#E04F33',
  wood: '#E6C29F',
  text: '#F5EFE6',
  textSecondary: '#A89F91',
} as const;

export type AppColors = typeof Colors;
