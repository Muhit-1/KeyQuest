import { createContext, useContext, useSyncExternalStore } from 'react';

export const StoreContext = createContext(null);

export const useStore = () => {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside <StoreContext.Provider>');
  return store;
};

/** Subscribes a component to the whole game state. */
export const useGameState = () => {
  const store = useStore();
  return useSyncExternalStore(store.subscribe, store.getState, store.getState);
};
