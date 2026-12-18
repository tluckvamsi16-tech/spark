import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { expoDriver } from '../db/expoDriver';
import { DEFAULT_SETTINGS, Repository, type Settings } from '../db/repository';
import { library } from '../content';
import type { Library } from '../content/library';
import { dark, light, type Palette } from '../theme/tokens';

interface AppState {
  repo: Repository;
  lib: Library;
  settings: Settings;
  updateSetting: <K extends keyof Settings>(key: K, value: Settings[K]) => Promise<void>;
  /** Incremented after every write so screens re-read their data. */
  dataVersion: number;
  notifyChanged: () => void;
  colors: Palette;
  isDark: boolean;
}

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const db = useSQLiteContext();
  const repo = useMemo(() => new Repository(expoDriver(db)), [db]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [dataVersion, setDataVersion] = useState(0);
  const system = useColorScheme();

  useEffect(() => {
    repo.getSettings().then(setSettings).catch(() => undefined);
  }, [repo, dataVersion]);

  const updateSetting = useCallback(
    async <K extends keyof Settings>(key: K, value: Settings[K]) => {
      setSettings((s) => ({ ...s, [key]: value }));
      await repo.setSetting(key, value);
    },
    [repo],
  );

  const notifyChanged = useCallback(() => setDataVersion((v) => v + 1), []);
  const isDark = settings.themeMode === 'dark' || (settings.themeMode === 'system' && system === 'dark');

  const value = useMemo<AppState>(
    () => ({
      repo,
      lib: library,
      settings,
      updateSetting,
      dataVersion,
      notifyChanged,
      colors: isDark ? dark : light,
      isDark,
    }),
    [repo, settings, updateSetting, dataVersion, notifyChanged, isDark],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

export function useColors(): Palette {
  return useApp().colors;
}

/**
 * Loads data from the repository and reloads whenever learner data changes.
 */
export function useData<T>(load: (repo: Repository) => Promise<T>, deps: React.DependencyList = []) {
  const { repo, dataVersion } = useApp();
  const [state, setState] = useState<{ data: T | undefined; error: Error | null; loading: boolean }>({
    data: undefined,
    error: null,
    loading: true,
  });

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true }));
    load(repo)
      .then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((error: Error) => alive && setState({ data: undefined, error, loading: false }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repo, dataVersion, ...deps]);

  return state;
}
