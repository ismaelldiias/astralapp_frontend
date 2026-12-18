import React, {
  createContext,
  useContext,
  useState,
  useEffect,
} from "react";

import { useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { lightTheme, darkTheme } from "../themes";


type ThemeMode = "light" | "dark" | "system";

type ThemeContextData = {
  theme: typeof lightTheme;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  isDark: boolean;
};

const ThemeContext = createContext<ThemeContextData>(
  {} as ThemeContextData
);

export const ThemeProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {

  const systemTheme = useColorScheme();

  const [themeMode, setThemeModeState] =
    useState<ThemeMode>("system");

  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    async function loadTheme() {
      const savedTheme = await AsyncStorage.getItem("themeMode");

      if (
        savedTheme === "light" ||
        savedTheme === "dark" ||
        savedTheme === "system"
      ) {
        setThemeModeState(savedTheme);
      }

      setLoaded(true);
    }

    loadTheme();
  }, []);

  const setThemeMode = async (mode: ThemeMode) => {
    setThemeModeState(mode);
    await AsyncStorage.setItem("themeMode", mode);
  };

  const isDark =
    themeMode === "system"
      ? systemTheme === "dark"
      : themeMode === "dark";

  const theme = isDark ? darkTheme : lightTheme;

  if (!loaded) return null;

  return (
    <ThemeContext.Provider
      value={{
        theme,
        themeMode,
        setThemeMode,
        isDark,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
