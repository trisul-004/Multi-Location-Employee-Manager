export const COLORS = {
  primary: '#002E6E',    // Deep teal - main actions, headers
  secondary: '#00BB77',  // Soft teal - secondary elements
  background: '#DCECFF', // Light blue-grey - backgrounds
  accent: '#FF0050',     // Soft pink - highlights, alerts
  warning: '#FF0050',    // Golden - warnings, notifications
  white: '#FFFFFF',
  text: '#2C3E50',       // Dark blue-grey - main text
  textLight: '#607D8B',  // Lighter text
};

export const SHADOWS = {
  small: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
}; 

const theme = {
  COLORS,
  SHADOWS
};

export default theme; 