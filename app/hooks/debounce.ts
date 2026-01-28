import type { DebouncedFunc } from 'lodash-es';
import { debounce, throttle } from 'lodash-es';
import { useMemo } from 'react';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const useDebounce = <T extends (...p: any[]) => any>(
  fn: T,
  deps: React.DependencyList = [],
): DebouncedFunc<T> => {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const debouncedFn = useMemo(() => debounce(fn, 200), [fn, deps]);
  return debouncedFn;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const useThrottle = <T extends (...p: any[]) => any>(
  fn: T,
  deps: React.DependencyList = [],
): DebouncedFunc<T> => {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const throttledFn = useMemo(() => throttle(fn, 100), [fn, deps]);
  return throttledFn;
};
