export const colors = {
  primary: '#2E7D32',
  primaryDark: '#1B5E20',
  primaryLight: '#E8F5E9',
  accent: '#FF8F00',
  accentLight: '#FFF3E0',
  danger: '#C62828',
  dangerLight: '#FFEBEE',
  warning: '#EF6C00',
  warningLight: '#FFF3E0',
  info: '#1565C0',
  infoLight: '#E3F2FD',
  text: '#1C2421',
  textMuted: '#5F6B66',
  border: '#DDE5E1',
  background: '#F5F8F6',
  card: '#FFFFFF',
  white: '#FFFFFF',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const radius = { sm: 8, md: 12, lg: 16, pill: 999 };

export const CATEGORIES = [
  { key: 'Vegetables', icon: 'leaf' },
  { key: 'Fruits', icon: 'nutrition' },
  { key: 'Meat & Fish', icon: 'fish' },
  { key: 'Dairy & Eggs', icon: 'egg' },
  { key: 'Bread & Grains', icon: 'pizza' },
  { key: 'Canned & Dry', icon: 'cube' },
  { key: 'Cooked Food', icon: 'restaurant' },
  { key: 'Drinks', icon: 'cafe' },
  { key: 'Other', icon: 'basket' },
];

export const UNITS = ['pcs', 'kg', 'g', 'L', 'ml', 'pack', 'can', 'serving'];

export const categoryIcon = (category) =>
  (CATEGORIES.find((c) => c.key === category) || CATEGORIES[CATEGORIES.length - 1]).icon;
