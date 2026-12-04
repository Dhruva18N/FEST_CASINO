import React, { createContext, useContext, useEffect, useState } from 'react';

export type TimeEra = 'now' | '1999' | '2010' | '2077';

interface EraContextValue {
  era: TimeEra;
  setEra: (next: TimeEra) => void;
}

const ERA_STORAGE_KEY = 'fcn_time_era_v1';

const EraContext = createContext<EraContextValue>({
  era: 'now',
  setEra: () => {},
});

function loadSavedEra(): TimeEra {
  try {
    const val = localStorage.getItem(ERA_STORAGE_KEY);
    if (val === '1999' || val === '2010' || val === '2077' || val === 'now') {
      return val;
    }
  } catch {
    // ignore
  }
  return 'now';
}

export function EraProvider({ children }: { children: React.ReactNode }) {
  const [era, setEraState] = useState<TimeEra>(() => loadSavedEra());

  useEffect(() => {
    const body = document.body;
    body.classList.remove('era-1999', 'era-2010', 'era-2077');
    if (era !== 'now') {
      body.classList.add(`era-${era}`);
    }
    try {
      localStorage.setItem(ERA_STORAGE_KEY, era);
    } catch {
      // ignore
    }
  }, [era]);

  const setEra = (next: TimeEra) => {
    setEraState(next);
  };

  return <EraContext.Provider value={{ era, setEra }}>{children}</EraContext.Provider>;
}

export function useEra() {
  return useContext(EraContext);
}
