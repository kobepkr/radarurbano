import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { palettes, Palette } from './tokens';

type ThemeValue = {
  dark: boolean;
  c: Palette;
  setDark: (value: boolean) => void;
  ready: boolean;
};

const STORAGE_KEY = 'modoOscuro';

const ThemeContext = createContext<ThemeValue>({
  dark: true,
  c: palettes.dark,
  setDark: () => {},
  ready: false,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [dark, setDarkState] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then(v => {
        if (v !== null) setDarkState(v === 'true');
      })
      .finally(() => setReady(true));
  }, []);

  const setDark = useCallback((value: boolean) => {
    setDarkState(value);
    AsyncStorage.setItem(STORAGE_KEY, String(value)).catch(() => {});
  }, []);

  const value = useMemo(
    () => ({ dark, c: dark ? palettes.dark : palettes.light, setDark, ready }),
    [dark, setDark, ready]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
