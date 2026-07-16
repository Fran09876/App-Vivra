import { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';
import { lightTheme, darkTheme, Theme } from './colors';

export const ThemeContext = createContext<{
  theme: Theme;
  isDark: boolean;
}>({ theme: lightTheme, isDark: false });

export function useTheme() {
  return useContext(ThemeContext);
}

export function useVivraTheme(): { theme: Theme; isDark: boolean } {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  return { theme: isDark ? darkTheme : lightTheme, isDark };
}

export { lightTheme, darkTheme };
export type { Theme };
