import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getInstalledApps,
  isNativeLauncherAvailable,
  launchApp as nativeLaunchApp,
} from '../services/nativeLauncher';
import {
  loadFavorites,
  moveFavorite as moveFavoriteList,
  reconcileFavorites,
  saveFavorites,
  toggleFavorite as toggleFavoriteList,
} from '../services/storageService';
import { AppCategory, AppItem } from '../types/launcher';

export function useInstalledApps() {
  const [installedApps, setInstalledApps] = useState<AppItem[]>([]);
  const [favoritePackages, setFavoritePackages] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState<AppCategory>('all');
  const [loading, setLoading] = useState<boolean>(true);
  const isNative = isNativeLauncherAvailable();

  const refreshApps = useCallback(async () => {
    setLoading(true);
    try {
      const [apps, storedFavs] = await Promise.all([
        getInstalledApps(),
        loadFavorites(),
      ]);
      const reconciled = reconcileFavorites(storedFavs, apps);
      setInstalledApps(apps);
      setFavoritePackages(reconciled);
      if (storedFavs === null) {
        await saveFavorites(reconciled);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshApps();
  }, [refreshApps]);

  const appByPackage = useMemo(() => {
    const map = new Map<string, AppItem>();
    for (const app of installedApps) {
      map.set(app.packageName, app);
    }
    return map;
  }, [installedApps]);

  const favoriteApps = useMemo(
    () =>
      favoritePackages
        .map((pkg) => appByPackage.get(pkg))
        .filter((app): app is AppItem => Boolean(app)),
    [favoritePackages, appByPackage]
  );

  const filteredInstalledApps = useMemo(() => {
    if (activeCategory === 'all') return installedApps;
    return installedApps.filter((app) => app.category === activeCategory);
  }, [installedApps, activeCategory]);

  const isFavorite = useCallback(
    (packageName: string) => favoritePackages.includes(packageName),
    [favoritePackages]
  );

  const toggleFavorite = useCallback((packageName: string) => {
    setFavoritePackages((prev) => {
      const next = toggleFavoriteList(prev, packageName);
      saveFavorites(next);
      return next;
    });
  }, []);

  const moveFavorite = useCallback(
    (packageName: string, direction: 'left' | 'right') => {
      setFavoritePackages((prev) => {
        const next = moveFavoriteList(prev, packageName, direction);
        saveFavorites(next);
        return next;
      });
    },
    []
  );

  const launchApp = useCallback(async (app: AppItem): Promise<boolean> => {
    return nativeLaunchApp(app.packageName);
  }, []);

  return {
    installedApps,
    favoriteApps,
    favoritePackages,
    filteredInstalledApps,
    activeCategory,
    setActiveCategory,
    isFavorite,
    toggleFavorite,
    moveFavorite,
    refreshApps,
    launchApp,
    loading,
    isNative,
  };
}
