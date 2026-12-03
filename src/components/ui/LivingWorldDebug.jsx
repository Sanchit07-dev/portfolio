// ─────────────────────────────────────────────
// DEV-ONLY LIVING WORLD DEBUG PANEL (lil-gui)
// Loaded dynamically ONLY in development mode (import.meta.env.DEV)
// Allows forcing Time of Day, Season, Weather, and Lightning flashes.
// ─────────────────────────────────────────────

import { useEffect } from 'react';
import { useGameStore } from '../../store/gameStore';
import { SEASONS, WEATHERS, getUTCTimeOfDay, getUTCSeason, getUTCWeather } from '../../utils/livingWorld';

export function LivingWorldDebug() {
  useEffect(() => {
    if (!import.meta.env.DEV) return undefined;

    let gui = null;
    let isMounted = true;

    import('lil-gui').then(({ default: GUI }) => {
      if (!isMounted) return;

      const store = useGameStore.getState();
      const params = {
        manualOverride: store.livingWorldOverride.enabled,
        timeOfDay: getUTCTimeOfDay(),
        season: getUTCSeason(),
        weather: getUTCWeather(),
        triggerLightning: () => useGameStore.getState().triggerLightning(),
        resetToUTC: () => {
          params.manualOverride = false;
          useGameStore.getState().resetLivingWorldOverride();
          gui.controllersRecursive().forEach((c) => c.updateDisplay());
        },
      };

      gui = new GUI({ title: 'Living World (Dev)' });
      gui.domElement.style.position = 'fixed';
      gui.domElement.style.top = '12px';
      gui.domElement.style.left = '50%';
      gui.domElement.style.transform = 'translateX(-50%)';
      gui.domElement.style.zIndex = '60';
      gui.close(); // Collapsed by default so it stays unobtrusive

      const pushOverride = () => {
        useGameStore.getState().setLivingWorldOverride({
          enabled: params.manualOverride,
          timeOfDay: params.timeOfDay,
          season: params.season,
          weather: params.weather,
        });
      };

      gui.add(params, 'manualOverride').name('Force Override').onChange(pushOverride);
      gui.add(params, 'timeOfDay', 0, 1, 0.01).name('Time (0-1)').onChange(() => {
        params.manualOverride = true;
        pushOverride();
        gui.controllersRecursive().forEach((c) => c.updateDisplay());
      });
      gui.add(params, 'season', SEASONS).name('Season').onChange(() => {
        params.manualOverride = true;
        pushOverride();
        gui.controllersRecursive().forEach((c) => c.updateDisplay());
      });
      gui.add(params, 'weather', WEATHERS).name('Weather').onChange(() => {
        params.manualOverride = true;
        pushOverride();
        gui.controllersRecursive().forEach((c) => c.updateDisplay());
      });
      gui.add(params, 'triggerLightning').name('Flash Lightning');
      gui.add(params, 'resetToUTC').name('Sync to UTC');
    });

    return () => {
      isMounted = false;
      if (gui) {
        gui.destroy();
      }
    };
  }, []);

  return null;
}
