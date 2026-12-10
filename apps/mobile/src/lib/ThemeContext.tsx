// Dark ("Night shade") / light ("Zion gold") theme switch.
// The choice is saved on the phone. Switching updates the shared colour
// tokens and remounts the screens so every style picks up the new palette.
import { type ReactNode, createContext, useCallback, useContext, useEffect, useState } from "react";
import { applyTheme, type ThemeMode } from "../theme";
import { getStr, setStr } from "./storage";

const KEY = "zion.theme";
export interface ThemeContextValue {
  mode: ThemeMode;
  ready: boolean;
  setMode: (m: ThemeMode | string) => Promise<void>;
  toggle: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue>({ mode: "dark", ready: false, setMode: async () => {}, toggle: async () => {} });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>("dark");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    getStr(KEY, "dark").then((m) => {
      applyTheme(m);
      setModeState(m === "light" ? "light" : "dark");
      setReady(true);
    });
  }, []);

  const setMode = useCallback(async (m: ThemeMode | string) => {
    const next: ThemeMode = m === "light" ? "light" : "dark";
    applyTheme(next);
    setModeState(next);
    await setStr(KEY, next);
  }, []);

  const toggle = useCallback(() => setMode(mode === "light" ? "dark" : "light"), [mode, setMode]);

  return <ThemeContext.Provider value={{ mode, ready, setMode, toggle }}>{children}</ThemeContext.Provider>;
}

export const useTheme = (): ThemeContextValue => useContext(ThemeContext);
