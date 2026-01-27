import type { DebouncedFunc } from 'lodash-es';
import { debounce, throttle } from 'lodash-es';
import { useMemo } from 'react';

export const useDebounce = <T extends (...p: any) => any>(
  fn: T,
  deps: React.DependencyList = [],
): DebouncedFunc<T> => {
  const debouncedFn = useMemo(() => debounce(fn, 200), [fn, deps]);
  return debouncedFn;
};

export const useThrottle = <T extends (...p: any) => any>(
  fn: T,
  deps: React.DependencyList = [],
): DebouncedFunc<T> => {
  const throttledFn = useMemo(() => throttle(fn, 100), [fn, deps]);
  return throttledFn;
};
