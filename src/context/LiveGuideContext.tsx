import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

interface LiveGuideContextValue {
  isLiveGuideActive: boolean;
  setLiveGuideActive: (active: boolean) => void;
  toggleLiveGuide: () => void;
}

const LiveGuideContext = createContext<LiveGuideContextValue>({
  isLiveGuideActive: false,
  setLiveGuideActive: () => {},
  toggleLiveGuide: () => {},
});

export const LiveGuideProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isLiveGuideActive, setIsLiveGuideActive] = useState(false);

  const toggleLiveGuide = useCallback(() => {
    setIsLiveGuideActive((prev) => !prev);
  }, []);

  useEffect(() => {
    if (!isLiveGuideActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsLiveGuideActive(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isLiveGuideActive]);

  return (
    <LiveGuideContext.Provider
      value={{
        isLiveGuideActive,
        setLiveGuideActive: setIsLiveGuideActive,
        toggleLiveGuide,
      }}
    >
      {children}
    </LiveGuideContext.Provider>
  );
};

export function useLiveGuide(): LiveGuideContextValue {
  return useContext(LiveGuideContext);
}
