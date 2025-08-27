// Shared UI theme for React Native Paper
import {MD3LightTheme as DefaultTheme, configureFonts} from 'react-native-paper';

const fontConfig = {
  config: {
    fontFamily: 'System',
  },
};

export const AppTheme = {
  ...DefaultTheme,
  roundness: 10,
  colors: {
    ...DefaultTheme.colors,
    primary: '#2196F3',
    secondary: '#1976D2',
    tertiary: '#00BCD4',
    surface: '#FFFFFF',
    background: '#F5F7FB',
    elevation: {
      ...DefaultTheme.colors.elevation,
    },
  },
  fonts: configureFonts({config: fontConfig.config}),
};

export default AppTheme;