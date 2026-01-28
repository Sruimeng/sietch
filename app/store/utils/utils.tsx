import { createContext, useContext, useEffect, useState } from 'react';
import { createStore, useStore, type StateCreator } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { useShallow } from 'zustand/shallow';

type Store<StoreState, StoreType> = (s: Partial<StoreState>) => StateCreator<StoreType>;

const createThisStore = <T, U>(state: Partial<T>, store: Store<T, U>) => {
  const storeWithSubscribe = subscribeWithSelector(store(state));
  return createStore(storeWithSubscribe);
};

export type Ref<T, U> = ReturnType<typeof createThisStore<T, U>>;

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    [symbol: symbol]: Ref<any, any>;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const create = <T extends Record<string, any>, U extends T>(
  name: string,
  store: Store<T, U>,
) => {
  const symbol = Symbol.for(name);
  const StoreContext = createContext<Ref<T, U> | undefined>(undefined);

  type Props = {
    children: React.ReactNode;
  } & Partial<T>;

  const Provider: React.FC<Props> = ({ children, ...state }) => {
    const isBrowser = typeof window !== 'undefined';
    const [storeInstance] = useState<Ref<T, U>>(() => {
      if (isBrowser) {
        const existingStore = window[symbol];
        if (existingStore) return existingStore;
      }
      return createThisStore(state as unknown as Partial<T>, store);
    });

    useEffect(() => {
      if (!isBrowser) return;
      if (!window[symbol]) {
        window[symbol] = storeInstance;
        return;
      }
      window[symbol].setState(state);
    }, [isBrowser, state, storeInstance]);

    return <StoreContext.Provider value={storeInstance}>{children}</StoreContext.Provider>;
  };

  function useThisStore(): U;
  function useThisStore<R>(selector: (s: U) => R): R;
  function useThisStore(s?: (s: U) => Partial<U>) {
    const store = useContext(StoreContext);
    if (!store) {
      throw new Error(`${name} must be used within StoreProvider`);
    }
    const fullback = (store: U) => store;
    const selector = s || fullback;
    return useStore(store, useShallow(selector));
  }

  const useThisVanillaStore = () => {
    const store = useContext(StoreContext);
    if (!store) {
      throw new Error(`${name} must be used within StoreProvider`);
    }
    return store;
  };

  return {
    Provider,
    useStore: useThisStore,
    useVanillaStore: useThisVanillaStore,
  };
};
